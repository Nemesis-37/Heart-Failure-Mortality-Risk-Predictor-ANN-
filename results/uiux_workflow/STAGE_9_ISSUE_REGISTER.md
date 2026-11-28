# STAGE 9 — PRIORITIZED ISSUE REGISTER

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Date:** 2026-11-29  
**Policy:** Read-Only Discovery — No Application Code Modified During Stage 9

---

## Summary Counts by Severity

- **CRITICAL:** 1 (`CRIT-01`)
- **HIGH:** 5 (`HIGH-01` to `HIGH-05`)
- **MEDIUM:** 4 (`MED-01` to `MED-04`)
- **LOW:** 3 (`LOW-01` to `LOW-03`)
- **INFO:** 1 (`INFO-01`)

---

## CRITICAL Issues

### CRIT-01: Unpartitioned Legacy `localStorage` Fallback Leaks Cross-Doctor Patient Data on Account Switch and HTTP 401/403 Failures
- **Severity:** **CRITICAL** *(Confirmed Defect)*
- **Description:** While `swrCache.js` partitions session caches by `doctorId`/`email` and clears them on logout, `assessmentStore.js` stores assessments and predictions in global unpartitioned keys (`hf_patient_assessments_v1`, `hf_patient_predictions_v1`). `App.jsx`'s `handleLogout` does not clear those keys, and both `queryBackendAssessments()` and `queryBackendHistory()` return `localStorage` contents (`source: 'cached_fallback'`) even when the backend returns HTTP **`401` or `403`** authorization failures. Additionally, `DashboardHome.jsx` (`loadDashboard`) falls back to `getAssessments()`/`getPredictions()` whenever a newly signed-in doctor has `0` server records.
- **Affected Files:**
  - [`frontend/src/services/assessmentStore.js`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/services/assessmentStore.js#L13-L212) (`L13-L212`, `L300-L465`)
  - [`frontend/src/App.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/App.jsx#L240-L270) (`handleLogout`)
  - [`frontend/src/pages/DashboardHome.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/DashboardHome.jsx#L249-L328)
- **Reproduction Steps:**
  1. Doctor A submits a prediction (`PT-SECRET-DOC-A`), which `DoctorDashboard.jsx` saves into `hf_patient_assessments_v1`.
  2. Doctor A logs out (`handleLogout` runs `clearAllSwrCache()` only).
  3. Doctor B signs in (or uses a token returning HTTP `403`) and loads `PatientAssessmentsPage`, `PredictionHistoryPage`, or `DashboardHome`.
- **Evidence:** `run_stage9_frontend_audit.mjs` observed `after_logout_legacy_localStorage_remaining: 1`, `docB_403_assessments_source: "cached_fallback"`, `docB_403_assessments_leaked_records: 1`, and `docB_403_leaked_patient_ref: "PT-SECRET-DOC-A"`.
- **Impact:** Direct cross-account PHI/patient-reference data exposure on shared workstations and authorization bypass fallback masking `401`/`403` errors.
- **Recommended Fix:** Scope any offline cache keys strictly per authenticated `doctorId` (or stop storing clinical records in unpartitioned `localStorage`), purge all clinical cache keys on `handleLogout`, and **never** fall back to cached records when `httpStatus` is `401` or `403`.
- **User Approval Required:** Yes (code change after Stage 9 sign-off).

---

## HIGH Issues

### HIGH-01: Hardcoded Plaintext Administrator Password Backdoor in Auth Endpoint & Version-Controlled `render.yaml`
- **Severity:** **HIGH** *(Confirmed Defect)*
- **Description:** `POST /auth/login` contains an unconditional equality check `elif payload.password == "admin_debashish123": password_matches = True` (`auth/router.py:809`) allowing that static password to authenticate the admin account even if `ADMIN_PASSWORD` is changed or reset via `/admin/reset-password`. The exact credentials are also committed in plaintext inside `render.yaml` and hardcoded as fallbacks in `main.py:92-93`.
- **Affected Files:**
  - [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L752-L815)
  - [`render.yaml`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/render.yaml#L17-L20)
  - [`main.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/main.py#L92-L93)
- **Reproduction Steps:** Inspect `auth/router.py:809` or `render.yaml:17-20`; POST `/auth/login` with configured admin email and `"admin_debashish123"`.
- **Evidence:** Direct code inspection + `run_stage9_audit.py` admin login success (`HTTP 200 role=ADMIN`).
- **Impact:** Complete compromise of the Hospital Administrator portal (approve/reject/suspend doctors, inspect verification documents) by anyone with repo access.
- **Recommended Fix:** Remove `elif payload.password == "admin_debashish123"` and default password literals from `main.py`/`render.yaml`; verify admin passwords strictly via Argon2id hash comparison and provision `ADMIN_EMAIL`/`ADMIN_PASSWORD` via secret environment variables (`sync: false`).
- **User Approval Required:** Yes.

### HIGH-02: Prediction Submission Flow (`DoctorDashboard.jsx`) Never Persists Assessments/Predictions to Backend Database (`/api/assessments`)
- **Severity:** **HIGH** *(Confirmed Defect)*
- **Description:** Submitting the Prediction Form calls `POST /predict` (stateless ML inference only) and then calls `saveAssessment()` + `savePrediction()` (`assessmentStore.js`), which write exclusively to browser `localStorage` and **never** call `POST /api/assessments` (or `POST /api/assessments/{id}/predictions`). Meanwhile, `PatientAssessmentsPage` and `PredictionHistoryPage` fetch live server rows from `/api/assessments` and `/api/history`.
- **Affected Files:**
  - [`frontend/src/DoctorDashboard.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/DoctorDashboard.jsx#L384-L415)
- **Reproduction Steps:**
  1. Log in as an approved doctor, fill all 11 features on Patient Risk Assessment, and submit prediction.
  2. Navigate to `Patient Assessments` or `Prediction History`.
  3. Notice the newly submitted prediction does not exist in `/api/assessments` or `/api/history` on the backend.
- **Evidence:** Direct inspection of `DoctorDashboard.jsx:300-415` (only `fetch` is `POST /predict`; no `POST /api/assessments` call exists) + `clinical/router.py:256-347` (which persists both `Assessment` and `Prediction` when `POST /api/assessments` receives inference fields).
- **Impact:** Broken E2E persistence across sessions, devices, and doctor record directories; creates divergence between Dashboard fallback, Results codes (`ASM-2026-...`), and live PostgreSQL/SQLite tables.
- **Recommended Fix:** Persist submitted assessments + prediction snapshots to `POST /api/assessments` (when `selectedRecord` is absent) or `PUT /api/assessments/{id}` + `POST /api/assessments/{id}/predictions` (when evaluating an existing assessment) upon successful `/predict`, using returned server IDs/codes.
- **User Approval Required:** Yes.

### HIGH-03: Unauthenticated Access Allowed on `/predict`, `/api/predict`, `/predict-ann`, and `/api/predict-ann`
- **Severity:** **HIGH** *(Confirmed Defect)*
- **Description:** Although `main.py` docstrings describe `/predict` and `/predict-ann` as *"Protected ... endpoint requiring authenticated physician"*, `get_auth_doctor` (`main.py:413-414`) returns `None` if no `Authorization` header is sent, allowing anonymous callers to invoke both prediction endpoints freely.
- **Affected Files:**
  - [`main.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/main.py#L405-L446) (`L573-L664`)
- **Reproduction Steps:** `POST /predict` or `POST /predict-ann` with valid 11-feature JSON payload and **no** `Authorization` header.
- **Evidence:** `run_stage9_audit.py` received `HTTP 200 OK` on both `/predict` and `/predict-ann` without credentials.
- **Impact:** Bypasses physician authentication & approval controls on clinical ML endpoints (and caused `test_endpoints.py` legacy confusion vs documented protected contract).
- **Recommended Fix:** Require `Depends(get_current_doctor)` (or raise `401 Unauthorized` inside `get_auth_doctor` when `authorization` is missing) unless an explicit documented public demo toggle is desired.
- **User Approval Required:** Yes.

### HIGH-04: Live PostgreSQL Compatibility, `render.yaml` Env Completeness & Real Gmail SMTP Delivery Remain Unverified
- **Severity:** **HIGH** *(Unverified Deployment Risk + Config Gap)*
- **Description:** PostgreSQL (`localhost:5433`) was unreachable locally, forcing SQLite fallback (`clinical_local.db`), and `SMTP_PASSWORD` was unset in `.env` while `render.yaml` declares neither `DATABASE_URL`, `FRONTEND_URL`, `ALLOWED_ORIGINS`, nor any `SMTP_*` variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`).
- **Affected Files:**
  - [`render.yaml`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/render.yaml)
  - [`backend/database/config.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/backend/database/config.py)
  - [`auth/email_service.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/email_service.py)
- **Reproduction Steps:** Boot app in production environment using only `render.yaml` manifest or run Alembic/E2E against live Render PostgreSQL & Gmail SMTP.
- **Evidence:** Direct inspection of `render.yaml` (missing keys), `run_stage9_audit.py` (`pwd_configured=False`), and PostgreSQL fallback logs across test runs.
- **Impact:** Production deployment will fail database startup without `DATABASE_URL` and block all doctor OTP signups (`EMAIL_DELIVERY_STATUS=BLOCKED`) unless manual Render environment variables are configured and tested against PostgreSQL 18 + Gmail App Password.
- **Recommended Fix:** Declare non-secret Render env placeholders (`sync: false`) in `render.yaml`, execute `alembic upgrade head` + `test_postgresql_e2e_verification.py` against a live PostgreSQL instance, and verify real Gmail SMTP delivery to an authorized test mailbox.
- **User Approval Required:** No for manual env setup / verification; Yes if modifying `render.yaml`.

### HIGH-05: SQLite Database (`clinical_local.db`) and Uploaded Profile Images Tracked in Git History
- **Severity:** **HIGH** *(Confirmed Defect)*
- **Description:** `git ls-files` reveals `clinical_local.db` and `19+` PNG files in `storage/profile_photos/` are tracked in Git even though `.gitignore` lists `*.db`. Test runs against SQLite fallback continuously dirty `clinical_local.db` (`M clinical_local.db`).
- **Affected Files:** [`clinical_local.db`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/clinical_local.db), `storage/profile_photos/*`, [`.gitignore`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/.gitignore)
- **Reproduction Steps:** Run `git ls-files | Where-Object { $_ -match "\.db$|storage/" }` followed by any backend test.
- **Evidence:** Verified directly via `git ls-files` & `git status -s` in Stage 9 (`M clinical_local.db`).
- **Impact:** Risk of committing local/test physician accounts, OTP hashes, session records, and patient assessments into remote repositories.
- **Recommended Fix:** Remove `clinical_local.db` and `storage/` assets from Git index (`git rm --cached`) and add `storage/` to `.gitignore`.
- **User Approval Required:** Yes.

---

## MEDIUM Issues

### MED-01: `ModelPerformancePage.jsx` Mislabels Research ANN as `"Production Active"` & `DashboardHome.jsx` Overstates Input Validation
- **Severity:** **MEDIUM** *(Confirmed Defect)*
- **Description:** [`ModelPerformancePage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/ModelPerformancePage.jsx#L51-L55) assigns `status: 'Production Active'` and `productionArchitecture` to `MODEL_DATA.ann`, contradicting the architecture rule that Logistic Regression is the sole production prediction model while ANN is a research benchmark. Additionally, [`DashboardHome.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/DashboardHome.jsx#L47) refers to `"11 validated baseline inputs"`.
- **Affected Files:** `frontend/src/pages/ModelPerformancePage.jsx`, `frontend/src/pages/DashboardHome.jsx`
- **Evidence:** Direct string audit (`ModelPerformancePage.jsx:55: status: 'Production Active'`, `DashboardHome.jsx:47`).
- **Impact:** Confuses clinicians or evaluators about which model runs in production and overstates external validation status.
- **Recommended Fix:** Change `MODEL_DATA.ann.status` to `'Research Benchmark'` and revise `"11 validated baseline inputs"` to `"11 baseline inputs"`.
- **User Approval Required:** Yes.

### MED-02: Hardcoded Static Admin Session Token Bypass Accepted Outside Production (`admin/security.py`)
- **Severity:** **MEDIUM** *(Confirmed Defect)*
- **Description:** `verify_admin_token` (`admin/security.py:39`) accepts the static token `"admin-debashish-session-token-2026"` whenever `APP_ENV != "production"` and `RENDER` is unset, bypassing HMAC verification.
- **Affected Files:** [`admin/security.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/admin/security.py#L38-L40)
- **Evidence:** `run_stage9_audit.py` verified `verify_admin_token("admin-debashish-session-token-2026")` returned `'admin-debashish-master'`.
- **Impact:** Any local/staging deployment misconfigured with `APP_ENV=development` accepts an unauthenticated hardcoded admin token.
- **Recommended Fix:** Remove the static admin token bypass and use signed tokens minted via `create_admin_token()` in tests/local runs.
- **User Approval Required:** Yes.

### MED-03: Eager Single CSS Bundle Exceeds Legacy `120 kB` Threshold (`124,950 B` Raw) & Stage 4 Contrast Upgrades Break Legacy Phase 15/16 Static Token Checks
- **Severity:** **MEDIUM** *(Confirmed Build / Test-Drift Finding)*
- **Description:** Production `dist/assets/index-*.css` measures `124,950 B` raw (`23,054 B` gzipped) because `neural-pulse.css` (`118,784 B`, 5,175 lines) bundles all page styles eagerly instead of lazy-splitting route-heavy `.pr-*` styles (~50.6 kB). Meanwhile, Phase 15 & Phase 16 audit scripts still assert superseded dark palette tokens (`--bg-secondary: #0B1220`, `--text-muted: #64748B`, `90deg` gradient) that were upgraded in Stage 4 to meet WCAG 2.2 AA contrast.
- **Affected Files:** [`frontend/src/styles/neural-pulse.css`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/styles/neural-pulse.css), [`scripts/test_phase15_frontend.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/scripts/test_phase15_frontend.py), [`scripts/test_phase16_refinement.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/scripts/test_phase16_refinement.py)
- **Evidence:** `run_stage9_frontend_audit.mjs` byte breakdown + Phase 15 (`19/21`) and Phase 16 (`9/11`) outputs.
- **Impact:** Fails legacy automated gates even when functional UX/accessibility is healthy; raw CSS parse cost slightly elevated vs modular route CSS.
- **Recommended Fix:** Split route-specific CSS (e.g., `.pr-*` into `PredictionResultsPage.css`) and update Phase 15/16 scripts to match Stage 4 WCAG AA tokens after review.
- **User Approval Required:** Yes.

### MED-04: In-Memory Login Rate Limiter & Admin Reset State Drop on Restart + PBKDF2 Legacy Fallback
- **Severity:** **MEDIUM** *(Architectural Limitation / Potential Risk)*
- **Description:** `_FAILED_LOGIN_ATTEMPTS` (`auth/session_service.py:45`) and `_ADMIN_PASSWORD_RESET` (`admin/router.py:150`) reside purely in Python process memory rather than database tables, resetting on server restart or across multiple workers. Also `auth/security.py:48-79` silently falls back to 50k-iteration PBKDF2 if `argon2-cffi` import fails.
- **Affected Files:** [`auth/session_service.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/session_service.py#L45), [`admin/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/admin/router.py#L150), [`auth/security.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/security.py#L48-L79)
- **Evidence:** Source inspection. Note `requirements.txt` pins `argon2-cffi==23.1.0` and Render free plan runs 1 instance.
- **Recommended Fix:** Persist admin reset OTPs in `EmailOTPs` / DB and rate-limit counters cleanly if scaling beyond 1 worker.
- **User Approval Required:** Yes.

---

## LOW Issues

### LOW-01: Unauthenticated `/auth/profile-photo/{doctor_id}` Endpoint Serves `dr.carter` Photo on Arbitrary Unknown IDs
- **Severity:** **LOW** *(Confirmed Defect)*
- **Description:** `auth/router.py:1134-1137` queries `(Doctor.doctor_id == doctor_id) | ((Doctor.email == "dr.carter@hospital.org") & (Doctor.doctor_id != None))` with no auth guard, causing non-existent doctor IDs to return HTTP `200 OK` with `dr.carter`'s photo instead of `404`.
- **Affected Files:** [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L1125-L1162)
- **Evidence:** `run_stage9_audit.py` received `HTTP 200` for `/auth/profile-photo/nonexistent-id-12345`.
- **Recommended Fix:** Remove the `OR` clause matching `dr.carter@hospital.org` cleanly and require authentication or scoped UUID checks.
- **User Approval Required:** Yes.

### LOW-02: Broken `pytest tests/` Collection & Legacy Pre-Redesign JS Test Scripts + Missing `pytest.ini`
- **Severity:** **LOW** *(Confirmed Defect)*
- **Description:** `tests/test_endpoints.py` executes HTTP calls at import time missing compulsory `patient_reference_id` (422 error during `pytest --collect-only tests/`), `pytest` without `python -m pytest` fails with `ModuleNotFoundError: No module named 'main'` due to missing `pytest.ini` `pythonpath = .`, and `tests/test_pdf_exclusion_filtering.js` / `tests/test_counselling_enhancements.js` fail due to pre-Stage-4 markup regexes/wording. Also `auth/schemas.py:50` emits a Pydantic V2 `class Config` deprecation warning.
- **Affected Files:** `tests/test_endpoints.py`, `tests/test_pdf_exclusion_filtering.js`, `tests/test_counselling_enhancements.js`, `auth/schemas.py`
- **Evidence:** `task-18510`, `task-18516`, `task-18523` execution logs.
- **Recommended Fix:** Add `pytest.ini` (`pythonpath = .`), convert `test_endpoints.py` to fixture-based functions with `patient_reference_id`, and align `tests/*.js` or retire obsolete pre-redesign assertions.
- **User Approval Required:** Yes.

### LOW-03: No Self-Service Doctor Password Reset Workflow
- **Severity:** **LOW** *(Functional Gap)*
- **Description:** Administrators have `/admin/forgot-password` -> `/verify-reset-otp` -> `/reset-password`, whereas physicians have no self-service password reset endpoint or UI flow and must rely on admin/manual intervention if forgotten.
- **Affected Files:** [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py), [`frontend/src/UnifiedLogin.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/UnifiedLogin.jsx)
- **Recommended Fix:** Add doctor OTP password reset if multi-user self-service onboarding is needed beyond controlled viva use.
- **User Approval Required:** Yes.

---

## INFO Items

### INFO-01: Headless Browser Responsive (`1440px`→`360px`), Print Preview, and Live Keyboard QA Not Executed
- **Severity:** **INFO** *(Test Environment Limitation)*
- **Description:** Playwright CLI and Python `playwright` are absent (`PY_PLAYWRIGHT=False`), so live Chromium layout geometry, theme switching visuals, `@media print`, clipboard permissions, and tab-order/screen-reader walkthroughs remain manual QA items (documented in Section 19 of [`STAGE_9_END_TO_END_RELEASE_READINESS_AUDIT.md`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/results/uiux_workflow/STAGE_9_END_TO_END_RELEASE_READINESS_AUDIT.md)).
- **User Approval Required:** No.
