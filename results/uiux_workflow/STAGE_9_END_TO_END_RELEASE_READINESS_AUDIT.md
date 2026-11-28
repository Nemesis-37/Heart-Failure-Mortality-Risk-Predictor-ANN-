# STAGE 9 — END-TO-END QUALITY & RELEASE READINESS AUDIT

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Audit Mode:** Strictly Read-Only Comprehensive Inspection, Empirical Testing & Verification  
**Date:** 2026-11-29  
**Audit Outcome:** **NOT READY** *(for unguarded production/public release; **CONDITIONALLY FEASIBLE ONLY FOR CONTROLLED LOCAL ACADEMIC DEMO** after resolving confirmed Critical/High auth & persistence findings — see Section 20)*

---

## 1. Executive Summary

A full-stack, read-only quality, security, ML-integrity, deployment, and regression audit was conducted across CardioPredict following Stages 1–8. Rather than assuming previous stages passed completely, source code, configuration files, git tracking, client-side caching, backend RBAC boundaries, SMTP behavior, ML pipeline parity, and existing regression scripts were independently inspected and tested.

### Headline Findings
- **Strengths Verified Empirically:**
  - Production **Logistic Regression** inference and log-odds feature contributions (`models/lr_explainer.py`) match the frozen scikit-learn `StandardScaler + LogisticRegression` pipeline (`11` features, post-baseline `time` strictly excluded, threshold `0.50`, `logit_reconstruction_error = 0.0` to `1.11e-16`). ANN research parity (`11 -> 64 -> 32 -> 1`, 2,881 parameters) also matches direct PyTorch inference.
  - Core **physician-to-physician database IDOR isolation** (`/api/assessments`, `/api/assessments/{id}`, `/api/history`), **doctor/admin role separation** on `/admin/*` vs `/api/assessments`, **OTP hashing & expiry/single-use enforcement**, **refresh-token rotation & logout revocation**, **Argon2id password hashing**, **CORS production origin locking**, and **TypeScript/ESLint/Vite production builds (`0` errors)** all passed verification.
- **Blocking Defects Uncovered During Stage 9:**
  - **1 CRITICAL (`CRIT-01`):** Legacy `localStorage` caches (`hf_patient_assessments_v1`, `hf_patient_predictions_v1`) in `assessmentStore.js` are unpartitioned by user, are **not cleared on logout**, and are **returned as `cached_fallback` even after HTTP `401`/`403` authorization failures** — confirmed empirically to leak Doctor A's `PT-SECRET-DOC-A` record to Doctor B after `403`.
  - **5 HIGH (`HIGH-01` to `HIGH-05`):**
    1. Unconditional hardcoded admin password backdoor (`"admin_debashish123"`) accepted inside `POST /auth/login` (`auth/router.py:809`) and committed plaintext inside `render.yaml:17-20` & `main.py:92-93`.
    2. `DoctorDashboard.jsx` submits `/predict` cleanly, **but saves resulting assessments/predictions only to `localStorage` (`hf_patient_*`) and never calls `POST /api/assessments`**, disconnecting live Prediction submissions from the live PostgreSQL/SQLite Assessment Directory and Prediction History pages.
    3. `get_auth_doctor` (`main.py:413-414`) **fails open** when the `Authorization` header is omitted (`POST /predict` and `POST /predict-ann` returned HTTP `200 OK` unauthenticated).
    4. **Live PostgreSQL & live Gmail SMTP delivery remain unverified** in this sandbox (`clinical_local.db` SQLite fallback active; `SMTP_PASSWORD` unset locally; `render.yaml` lacks `DATABASE_URL` and all `SMTP_*` keys).
    5. `clinical_local.db` and `storage/profile_photos/*.png` are tracked in Git (`git ls-files`) despite `.gitignore` entries.

---

## 2. Repository Architecture

| Layer | Key Modules & Entry Points | Interaction Summary |
| :--- | :--- | :--- |
| **Frontend (React 18 + Vite 6 + TS + Tailwind CSS)** | [`main.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/main.jsx), [`App.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/App.jsx), [`UnifiedLogin.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/UnifiedLogin.jsx), [`DoctorDashboard.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/DoctorDashboard.jsx), [`PredictionResultsPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/PredictionResultsPage.jsx), [`PatientAssessmentsPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/PatientAssessmentsPage.jsx), [`PredictionHistoryPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/PredictionHistoryPage.jsx), [`AdminDashboard.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/AdminDashboard.jsx) | Single-page React application with lazy-loaded route/modal chunks, Neural Pulse Obsidian Dark + Clinical Frost Light themes ([`neural-pulse.css`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/styles/neural-pulse.css)), [`apiConfig.js`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/apiConfig.js) single-flight JWT refresh wrapper, and [`swrCache.js`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/utils/swrCache.js) + [`assessmentStore.js`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/services/assessmentStore.js). |
| **Backend API (FastAPI + Uvicorn)** | [`main.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/main.py) | Loads frozen LR/ANN artifacts at boot, serves `/predict` (`/api/predict`), `/predict-ann` (`/api/predict-ann`), `/health`, `/db-health`, mounts `/auth`, `/admin`, `/assessments`/`/history`/`/dashboard/*` (both root and `/api`), and serves `frontend/dist` SPA fallback. |
| **Authentication & Email Service** | [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py), [`auth/dependencies.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/dependencies.py), [`auth/session_service.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/session_service.py), [`auth/email_service.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/email_service.py), [`auth/security.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/security.py) | Argon2id password hashing, HMAC-SHA256 short-lived JWT access tokens (`30m`), rotated DB refresh sessions (`7d`/`30d`), PBKDF2-hashed single-use 6-digit OTPs (`5m` TTL, max 5 attempts), and SMTP TLS delivery. |
| **Administration** | [`admin/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/admin/router.py), [`admin/security.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/admin/security.py) | HMAC-signed `12h` admin tokens, overview metrics, doctor verification/approval queue, credential document streaming, suspension toggle, and OTP-based admin password recovery. |
| **Clinical & Database Layer** | [`clinical/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/clinical/router.py), [`backend/database/config.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/backend/database/config.py), [`backend/database/models.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/backend/database/models.py), [`alembic/`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/alembic/env.py) | SQLAlchemy 2.0 ORM (`Doctors`, `Administrators`, `EmailOTPs`, `DoctorSessions`, `Assessments`, `Predictions`), Alembic migrations targeting `clinical` schema in PostgreSQL (`postgresql+psycopg2`), with dev-only SQLite fallback (`clinical_local.db`). |
| **ML Inference & Explainer** | [`logistic_regression_pipeline.joblib`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/models/logistic_regression_pipeline.joblib), [`lr_explainer.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/models/lr_explainer.py), [`ann_model.pth`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/models/ann_model.pth) | Frozen `11`-feature `StandardScaler -> LogisticRegression` production pipeline (`time` excluded) + PyTorch `11->64->32->1` research checkpoint. |

---

## 3. Audit Scope

Covered 100% of repository subsystems without editing any application source file, ML artifact, database schema, or test file:
1. Frontend SPA, routes, validation, local/session storage, error/loading/empty states, clinical claims, CSS/JS build output.
2. Backend FastAPI routers (`/auth`, `/admin`, `/api/assessments`, `/api/history`, `/dashboard`, `/predict`, `/predict-ann`, `/health`, `/db-health`).
3. Database config, ORM models, Alembic migrations, SQLite fallback, and Git tracked files.
4. Render deployment config (`render.yaml`, `render-build.sh`), `.env.example`, and SMTP email integration.
5. Regression test suites (`tsc`, `eslint`, `vite build`, `pytest`, Phase 12/14/15/16 scripts, Stage 7/8/9 SSR & API checks).

---

## 4. Testing Environment

- **OS & Runtimes:** Windows, Python 3.13, Node.js v22.14.0, TypeScript 5.8.3, ESLint 10.16.0, Vite 6.4.4.
- **Database Active During Audit:** **SQLite offline fallback (`clinical_local.db`)** (`ALLOW_SQLITE_OFFLINE=true`), because local PostgreSQL port (`5433`) was unreachable. **Live PostgreSQL was NOT tested.**
- **Network & Browser Automation:** Offline sandbox (no external internet, no SMTP server reachability); `PY_PLAYWRIGHT=False` (no Playwright browser binary installed). **Live Chrome visual/DOM checks were NOT EXECUTED.**
- **Secrets Policy:** `.env` values were never read or printed; only boolean config checks (`host_configured`, `user_configured`, `pwd_configured`) were logged.

---

## 5. Authentication Results

| Test Name | Expected Result | Actual Result | Status | Evidence / Reference | Severity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Doctor JSON Registration & OTP Generation | HTTP 201, `email_verified=False`, `verification_status=PENDING` | HTTP 201, `email_verified=False`, `verification_status=PENDING` | **PASS** | [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L631-L721) | — |
| Unverified Doctor Login Blocked | HTTP 403 Forbidden | HTTP 403 Forbidden | **PASS** | [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L901-L905) | — |
| OTP Wrong Code / Valid Verify / Single-Use | 400 -> 200 `verified` -> 200 `already_verified` | `wrong=400`, `valid=200`, `replay=already_verified` | **PASS** | [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L522-L628) | — |
| Pending Admin Approval Login Blocked | HTTP 403 Forbidden | HTTP 403 Forbidden | **PASS** | [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L908-L919) | — |
| Approved Doctor Login, JWT & Refresh Rotation | 200 access + rotated refresh; old refresh -> 401 | `rotate=200`, `old_reuse=401` | **PASS** | [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L930-L1001) | — |
| Logout Refresh Session Revocation | Logout 200; post-logout refresh rejected 401 | `logout=200`, `post_logout=401` | **PASS** | [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L1004-L1016) | — |
| Invalid Credentials & Login Rate Limiting | Wrong password 401; 5 failures triggers 429 | 401 observed (`T06`, `T07`); in-memory rate limit confirmed in source | **PASS** | [`auth/session_service.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/session_service.py#L45-L89) | — |
| Admin Unified Login Hardcoded Backdoor | Authenticate via hashed DB password / env only | `"admin_debashish123"` bypasses hash check unconditionally | **FAIL** | [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L809) | **HIGH** |
| Doctor Password Reset Flow | N/A if unimplemented, or full OTP reset | Not implemented for physicians (only Admins have forgot/reset OTP) | **INFO** | [`UnifiedLogin.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/UnifiedLogin.jsx), [`admin/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/admin/router.py#L274-L487) | **LOW** |

---

## 6. Doctor Workflow Results

| Test Name | Expected Result | Actual Result | Status | Evidence / Reference | Severity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Form Validation (Missing `patient_reference_id`, Out-of-Range Numerics) | Client-side validation + HTTP 422 backend rejection | Both reject invalid/missing inputs cleanly | **PASS** | [`DoctorDashboard.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/DoctorDashboard.jsx#L116-L276), [`main.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/main.py#L449-L473) | — |
| Production LR Prediction & Results Display | Logistic Regression probability, `0.50` threshold, 11 feature contributions | Exact match across API & SSR (`0.0263`/`2.6%`, `0.9555`/`95.6%`) | **PASS** | `test_phase14_prediction_redesign.py` (`31/31`), `verify_stage7.mjs` (`5/5`) | — |
| E2E Persistence from Prediction Form to Live DB / Directory / History | Submitting prediction persists record in server `/api/assessments` & `/api/history` | `DoctorDashboard.jsx` saves ONLY to `localStorage`; server `/api/assessments` & `/api/history` do not receive the new record | **FAIL** | [`DoctorDashboard.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/DoctorDashboard.jsx#L384-L415) | **HIGH** |
| Unauthenticated `/predict` Access Blocked | Missing `Authorization` rejected with HTTP 401 | Returns **HTTP 200 OK** when `Authorization` omitted | **FAIL** | [`main.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/main.py#L413-L414) | **HIGH** |

---

## 7. Admin Workflow Results

| Test Name | Expected Result | Actual Result | Status | Evidence / Reference | Severity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Admin Overview, Activity & Directory APIs | HTTP 200 real counts & doctor list (no patient clinical values leaked) | `overview=200`, `activity=200`, `docs=200`, `approve=200` | **PASS** | [`admin/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/admin/router.py#L494-L995), `test_admin_and_clinical.py` | — |
| Doctor Suspension & Immediate Access Revocation | Toggle active blocks suspended doctor on `/api/assessments` with HTTP 403 | HTTP `403 Forbidden` verified immediately | **PASS** | `run_stage9_audit.py` | — |
| Non-Prod Static Admin Token Bypass | Strict HMAC verification in all environments | `verify_admin_token("admin-debashish-session-token-2026")` accepted when `APP_ENV != "production"` & `RENDER` unset | **FAIL** | [`admin/security.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/admin/security.py#L38-L40) | **MEDIUM** |
| Admin UI Loading, Error, Retry & Empty States | Accessible `ModalDialog`, `ErrorState`, retry callbacks | Verified in static code + Phase 15/Stage 8 workflow checks; live clicks unexecuted | **PASS (Static/SSR)** | [`AdminDashboard.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/AdminDashboard.jsx#L104-L200), `test_uiux_workflow.py` | — |

---

## 8. Patient Assessment Results

| Test Name | Expected Result | Actual Result | Status | Evidence / Reference | Severity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Backend CRUD & Validation (`/api/assessments`) | Create (201), List (200), Detail (200), Update (200), Delete (200 -> 404), Invalid (422) | All verified passing on SQLite fallback | **PASS** | `verify_stage8_api.py` (`7/7`), `test_assessments_and_dashboard.py` (`30/30`) | — |
| Search & Backend Pagination Contract | `?page=1&limit=10&patient_reference=...` filters accurately without dropping filter state | Exact match on API + UI SSR | **PASS** | [`PatientAssessmentsPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/PatientAssessmentsPage.jsx#L100-L150), `verify_stage8_api.py` | — |
| Delete Confirmation & Non-Optimistic Removal | Confirmation required; waits for backend response; keeps record if failed | `ConfirmDialog` (`alertdialog`) waits for `await mutateBackendAssessment('DELETE', ...)`; preserves row on throw | **PASS** | [`PatientAssessmentsPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/PatientAssessmentsPage.jsx#L305-L335) | — |
| Duplicate Submission Protection (`DoctorDashboard` & Assessment Modal) | Synchronous submit lock / disabled state prevents double POST | `submittingRef` on Prediction Form & `mutationPending` on Assessments Form verified | **PASS** | [`DoctorDashboard.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/DoctorDashboard.jsx#L202-L286), [`PatientAssessmentsPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/PatientAssessmentsPage.jsx#L747) | — |

---

## 9. Prediction History Results

| Test Name | Expected Result | Actual Result | Status | Evidence / Reference | Severity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| History Load & Verbatim Stored Data | Stored probability, class, model, threshold match DB without recalculation | Verified exact stored `0.642` Class 1; `feature_contributions` omitted | **PASS** | `verify_stage8_api.py`, [`PredictionHistoryPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/PredictionHistoryPage.jsx) | — |
| Point-in-Time Notice & Missing Input Disclosure | Clear explanation when raw biomarkers/log-odds are not stored in `PredictionOut` | Rendered explicitly via Historical Payload Scope banner | **PASS** | [`PredictionHistoryPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/PredictionHistoryPage.jsx#L510-L518) | — |
| Model Filter Honesty & No Server Delete Action | Single production LR model shown as fact; API history rows have no fake Delete action | Confirmed `!histHtml.includes('id="filter-hist-model"')` when only LR exists; Delete icon shown only for local cache items | **PASS** | `verify_stage8.mjs`, [`PredictionHistoryPage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/PredictionHistoryPage.jsx#L380-L392) | — |

---

## 10. Account Isolation & Security Results

| Test Name | Expected Result | Actual Result | Status | Evidence / Reference | Severity |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Backend Cross-Doctor IDOR (`/api/assessments`, `/api/history`) | Doctor B receives HTTP 404 on Doctor A record & empty lists | HTTP `404` & `[]` verified across GET/PUT/DELETE/history | **PASS** | `verify_stage8_api.py`, `test_assessments_and_dashboard.py` | — |
| Role Boundary Isolation (`Doctor -> /admin/*`, `Admin -> /api/assessments`) | Strictly blocked (`401`/`403`) | `Doctor -> /admin/overview`: `403`; `Admin -> /api/assessments`: `401` | **PASS** | `run_stage9_audit.py` | — |
| Legacy Cached Fallback Isolation & Auth Error Leakage | Clearing logout purges user cache; 401/403 must never return another doctor's cached data | **FAIL:** Logout leaves `hf_patient_assessments_v1` & `hf_patient_predictions_v1` intact; Doctor B `403` returned `source: "cached_fallback"` containing Doctor A's `PT-SECRET-DOC-A`! | **FAIL** | `run_stage9_frontend_audit.mjs`, [`assessmentStore.js`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/services/assessmentStore.js#L13-L212,300-465), [`App.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/App.jsx#L240-L270), [`DashboardHome.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/DashboardHome.jsx#L249-L328) | **CRITICAL** |
| SWR In-Memory/Session Cache Isolation (`swrCache.js`) | Per-doctor scoped key `np_swr:<scope>:*`; cleared on logout | Isolated (`swr_cache_docB_key_isolated=true`) | **PASS** | [`swrCache.js`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/utils/swrCache.js), `test_phase15_frontend.py` | — |
| CORS Policy & Untrusted Origin Rejection | Render origin & localhost allowed in dev; arbitrary untrusted origin blocked | Untrusted `HTTP 400`, trusted allowed `HTTP 200` | **PASS** | `test_phase12_ml_security_audit.py` (`SEC04-SEC06`) | — |
| Unauthenticated `/auth/profile-photo/{doctor_id}` Fallback | Return 404 on unknown IDs | Returned HTTP 200 serving `dr.carter@hospital.org` photo via broad `OR` filter | **FAIL** | `run_stage9_audit.py`, [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L1134-L1137) | **LOW** |
| SQLite Database & Profile Images Tracked in Git | Ignored via `.gitignore` | `clinical_local.db` & `storage/profile_photos/*.png` tracked in `git ls-files` | **FAIL** | `git ls-files` output | **HIGH** |

---

## 11. Gmail SMTP & Email Verification Results

- **Provider & Config:** Configured via environment variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME` / `SMTP_EMAIL`, `SMTP_PASSWORD` [Gmail App Password expected for `smtp.gmail.com:587` TLS or `465` SSL], `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME`, `SMTP_USE_TLS`) in [`auth/email_service.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/email_service.py#L36-L84) and [`.env.example`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/.env.example#L36-L44). Credentials are read strictly from environment variables (not hardcoded).
- **Token Security:** 6-digit OTP generated with `secrets.choice`, stored PBKDF2-HMAC-SHA256 salted hash (`$otp$v=1$`), `5`-minute expiration, single-use (`is_used = True`), max `5` verification attempts, and `60`s cooldown in non-dev mode ([`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py#L376-L628)).
- **Production Fail-Closed Verification:** When `APP_ENV=production` and SMTP credentials are missing, `send_email_otp` returns `(False, "Email delivery is not configured...", None)` and `19/19` cases in `test_otp_smtp_production.py` passed (`exit 0`).
- **Real Email Delivery Status:** **NOT VERIFIED / BLOCKED** — offline sandbox lacks network access, local `SMTP_PASSWORD` is unset (`pwd_configured=False`), and `render.yaml` declares no `SMTP_*` keys.

---

## 12. ML Pipeline Integrity & Clinical Communication Results

- **Production LR Verification:** [`logistic_regression_pipeline.joblib`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/models/logistic_regression_pipeline.joblib) (`StandardScaler -> LogisticRegression`), [`feature_names.joblib`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/models/feature_names.joblib) strictly contains `11` baseline features without `time`; threshold = `0.50`; `explain_logistic_prediction` reconstructs pipeline decision function to `< 1e-15` raw error; probability matches `round(prob, 4)`.
- **Research ANN Isolation:** [`DoctorDashboard.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/DoctorDashboard.jsx#L308) strictly calls Logistic Regression (`'lr'`). However, **copy defect found (`MED-01`)**: [`ModelPerformancePage.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/ModelPerformancePage.jsx#L51-L55) still sets `MODEL_DATA.ann.status = 'Production Active'` alongside `productionArchitecture`, misrepresenting the research ANN's production status! Additionally [`DashboardHome.jsx`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/DashboardHome.jsx#L47) phrases inputs as `"11 validated baseline inputs"` rather than unvalidated cohort features.
- **Safety Governance:** `PredictionResultsPage.jsx` and `featureExplanations.js` properly disclose educational-prototype scope, `N = 299` retrospective sample, non-modifiable factors (`Age`, `Biological Sex`), and UI groupings vs `0.50` threshold without prescriptive medication instructions (`P14` + `verify_stage7.mjs` passed).

---

## 13. Browser & Responsive QA Results

- **Tooling Check:** `PY_PLAYWRIGHT = False`, no Chromium/Playwright binary available in sandbox.
- **Verified Automatically (Static / CSS / SSR):** CSS `@container` queries, mobile card adapter `@media (max-width: 768px)`, `>= 44px` touch target rules under `(pointer: coarse), (max-width: 768px)`, both dark (`html.dark`) and light (`Clinical Frost`) token blocks, and SSR rendering of all 13 pages/layouts passed in `test_phase15_frontend.py`, `verify_stage7.mjs`, and `verify_stage8.mjs`.
- **Live Browser Checks (`1440px`, `1280px`, `1024px`, `768px`, `390px`, `360px`):** **NOT EXECUTED** (requires manual QA in Chrome DevTools; see Section 19).

---

## 14. Accessibility Results

- **Verified Automatically:**
  - Dark & Light WCAG 2.2 AA color contrast ratios verified mathematically in `test_uiux_workflow.py` (`16/16` PASS): dark primary `17.89:1`, secondary `7.3:1`, muted `6.2:1`, risk-high `6.28:1`; light primary `18.54:1`, secondary `7.58:1`, muted `6.2:1`, risk-high `6.29:1`, risk-moderate `5.02:1`, risk-low `5.48:1`.
  - Accessible `ModalDialog` semantics, non-color indicators (`StatusBadge` dot/labels, threshold scale distinctions), `<label>` associations, `aria-live="polite"` announcements, `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast: more`, and `MotionConfig reducedMotion="user"` verified in source & SSR.
- **Live Screen-Reader / Tab-Order Testing:** **NOT EXECUTED** (requires manual browser keyboard & AT verification).

---

## 15. Regression Test Results (Complete Observed Inventory)

| Command / Suite | Observed Outcome | Classification | Notes |
| :--- | :--- | :--- | :--- |
| `npm.cmd --prefix frontend run typecheck` | **PASS** (`exit 0`, 0 errors) | Clean | TypeScript strict build clean |
| `npm.cmd --prefix frontend run lint` | **PASS** (`exit 0`, 0 errors, 0 warnings) | Clean | ESLint clean |
| `npm.cmd --prefix frontend run build` | **PASS** (`exit 0`, 2653 modules) | Clean | Prod assets generated |
| `python scripts/test_uiux_workflow.py` | **PASS** (`16/16`, `exit 0`) | Clean | Design tokens, contrast, TS UI primitives SSR |
| `python scripts/test_phase14_prediction_redesign.py` | **PASS** (`31/31`, `exit 0`) | Clean (SQLite) | Prediction form/results API + LR math + SSR |
| `python scripts/test_phase12_auth_db_audit.py` | **PASS** (`50/50`, `exit 0`) | Clean (SQLite) | Auth, OTP, Admin review, DB persistence |
| `python scripts/test_phase12_ml_security_audit.py` | **PASS** (`33/33`, `exit 0`) | Clean (SQLite) | LR/ANN parity, 422 bounds, CORS, JWT, bundle secrets |
| `python scripts/test_otp_smtp_production.py` | **PASS** (`19/19`, `exit 0`) | Clean (Mocked SMTP) | Prod fail-closed & mocked TLS SMTP |
| `python scripts/test_assessments_and_dashboard.py` | **PASS** (`30/30`, `exit 0`) | Clean (SQLite) | CRUD, IDOR 404, analytics isolation, LR/ANN |
| `python scripts/test_admin_and_clinical.py` | **PASS** (`5/5`, `exit 0`) | Clean (SQLite) | Admin overview, directory, stats |
| `python tests/test_ann_prediction.py` | **PASS** (`exit 0`) | Clean | Direct PyTorch inference (`0.1923`) |
| `python scripts/test_artifacts_compatibility.py` | **PASS** (`exit 0`) | Clean | NumPy/Pandas/Sklearn/PyTorch/Joblib artifact load |
| `python -m pytest -q tests/test_profile_photo_flow.py` | **PASS** (`1/1`, `exit 0`) | Clean (SQLite) | Passed with `python -m pytest`; bare `pytest` fails without `pytest.ini` (`pythonpath = .`) |
| `verify_stage7.mjs`, `verify_stage8.mjs`, `verify_stage8_api.py` | **PASS** (`5/5`, All, `7/7`) | Clean (SQLite) | Stages 7 & 8 unit, SSR & backend API contracts |
| `python scripts/test_phase15_frontend.py` | **FAIL (`19/21`, `exit 1`)** | **2 Legacy / Perf Findings** | Obsolete Stage 15 tokens (`--bg-secondary: #0B1220`, `--text-muted: #64748B` replaced in Stage 4 for WCAG AA) + CSS `124,950 B > 120,000 B` threshold |
| `python scripts/test_phase16_refinement.py` | **FAIL (`9/11`, `exit 1`)** | **2 Outdated Assertions** | Obsolete `--bg-secondary: #0B1220` + `90deg` vs `135deg` CTA gradient from Stage 4 |
| `pytest --collect-only -q tests/` | **ERROR** (`test_endpoints.py` HTTP 422) | **Outdated Test Script** | `tests/test_endpoints.py:55` executes at import time without compulsory `patient_reference_id` |
| `node tests/test_pdf_exclusion_filtering.js` & `test_counselling_enhancements.js` | **FAIL** (`exit 1`) | **Outdated Regex/Strings** | Pre-Stage-4 regex parser & removed disclaimer wording |
| `run_stage9_audit.py` & `run_stage9_frontend_audit.mjs` | **Confirmed Defects** | **Genuine Bugs** | Unauthenticated `/predict`, hardcoded admin backdoor, unscoped `localStorage` fallback leak on 403, `dr.carter` photo leak |

---

## 16. Performance & CSS Bundle Findings

- **Root Cause Analysis of CSS Bundle Size (`124,950 B` raw vs `120,000 B` ceiling):**
  - `frontend/dist/assets/index-a7FEItcA.css` = **`124,950 B` raw (`23,054 B` gzipped — 18.4% of raw size)**.
  - [`neural-pulse.css`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/styles/neural-pulse.css) accounts for **`118,784 B`** (`5,175` lines) imported eagerly via [`index.css`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/index.css) (`60 B`), plus eagerly bundled base styles (`AuthPages.css` etc.). Notably, Prediction Results (`.pr-*` `~50.6 kB` + Stage 7 `~6.9 kB`) and Assessments/History (`~2.6 kB`) sit inside the single global stylesheet rather than lazy-loaded per-route CSS modules.
  - Because Vite gzips this to `23.05 kB` on the wire, network transfer impact is low, while raw byte count will stay slightly above `120 kB` until `.pr-*` and secondary-page CSS are split into route-scoped stylesheets (`PredictionResultsPage.css`).
- **JS Bundle:** `index-C2A8GUkW.js` = `412,358 B` raw (`130,363 B` gzipped), well below the `450 kB` target thanks to lazy-loading 10 routes/modals (`AdminDashboard` `65.53 kB`, `PredictionResultsPage` `69.01 kB`, etc.).

---

## 17. Render Deployment Readiness

- **Verified by Source Inspection:**
  - Single-service build (`render-build.sh`: `npm --prefix frontend install && npm --prefix frontend run build && python -m pip install -r requirements.txt`) builds `frontend/dist` served natively by FastAPI (`main.py:669-686`) with SPA catch-all excluding API prefixes.
  - Production startup fails closed if SQLite fallback is attempted (`APP_ENV=production` / `RENDER` requires PostgreSQL `DATABASE_URL` in `backend/database/config.py:157-159`) and skips Demo Doctor seeding unless `DEMO_MODE=true`.
- **Deployment Blockers / Gaps Identified:**
  1. `render.yaml` commits plaintext `ADMIN_EMAIL` (`debashish.g333@gmail.com`) and `ADMIN_PASSWORD` (`admin_debashish123`) into Git.
  2. `render.yaml` omits required `DATABASE_URL` (PostgreSQL link), `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `FRONTEND_URL`, and `ALLOWED_ORIGINS` env entries.
  3. **Live Render Service Verification:** **NOT VERIFIED** (no external network requests made to Render live deployment).

---

## 18. PostgreSQL Verification Status

- **NOT VERIFIED.** Local PostgreSQL (`localhost:5433/heartmortality`) was unreachable throughout the audit; `backend/database/config.py` fell back to SQLite (`clinical_local.db`). While Alembic migrations exist (`alembic/versions/20261114_01` through `20261123_06`), live PostgreSQL `clinical` schema creation, Alembic `upgrade head`, connection pooling, and PostgreSQL SQL dialect execution (`func.lower`, timezone handling, partial unique index on `Doctors.username`) remain unverified in this environment.

---

## 19. Outstanding Manual Checks

1. **Live Chrome Responsive & Visual QA (`1440px`, `1280px`, `1024px`, `768px`, `390px`, `360px`):** Test Obsidian Dark and Clinical Frost Light across Login, Register, OTP, Doctor Dashboard, Prediction Form, Prediction Results (`@media print` preview + PDF download + clipboard), Patient Assessments, Prediction History, and Admin Dashboard.
2. **Keyboard-Only & Screen-Reader Accessibility Pass:** Verify tab ring visibility, skip link, ARIA live announcements, chart row keyboard activation, and modal focus traps in a live browser.
3. **PostgreSQL End-to-End Run:** Execute `alembic upgrade head` and `scripts/test_postgresql_e2e_verification.py` against a real PostgreSQL instance.
4. **Live Gmail SMTP Dispatch Check:** Configure dedicated test Gmail App Password in local/Render env vars and verify real OTP delivery + approval/rejection emails end-to-end.
5. **Post-Fix Regression Verification:** Re-run `run_stage9_audit.py` and `run_stage9_frontend_audit.mjs` once `CRIT-01` and `HIGH-01..05` are remediated.

---

## 20. Final Release-Readiness Assessment

- **Overall Status:** **NOT READY** *(for open/production deployment; **CONDITIONALLY FEASIBLE FOR CONTROLLED SINGLE-USER ACADEMIC VIVA ONLY** if operated by one trusted demonstrator on localhost SQLite until fixes land — and **NOT READY FOR MULTI-ACCOUNT DEMONSTRATION OR PUBLIC DEPLOYMENT** until `CRIT-01`, `HIGH-01`, `HIGH-02`, and `HIGH-03` are resolved)*.
- **Clinical Validation Notice:** CardioPredict is an **educational machine-learning prototype** trained on a retrospective 299-patient cohort (`UCI Heart Failure`). It is **not clinically validated**, certified, or suitable for real-world clinical triage or medical decisions.
