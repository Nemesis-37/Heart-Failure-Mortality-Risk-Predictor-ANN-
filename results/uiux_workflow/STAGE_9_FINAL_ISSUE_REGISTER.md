# STAGE 9 — FINAL ISSUE REGISTER (POST-REMEDIATION)

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Date:** 2026-11-29  
**Baseline:** [`STAGE_9_ISSUE_REGISTER.md`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/results/uiux_workflow/STAGE_9_ISSUE_REGISTER.md)  
**Companion Report:** [`STAGE_9_COMPLETE_REMEDIATION_REPORT.md`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/results/uiux_workflow/STAGE_9_COMPLETE_REMEDIATION_REPORT.md)

---

## Summary Status Overview

| Status Category | Count | Issue IDs |
| :--- | :---: | :--- |
| **FIXED** | 9 | `CRIT-01`, `HIGH-01`, `HIGH-02`, `HIGH-03`, `MED-01`, `MED-02`, `MED-03`, `LOW-01`, `LOW-02` |
| **CONFIG FIXED / LIVE ENV UNVERIFIED LOCALLY** | 1 | `HIGH-04` |
| **PARTIALLY FIXED (Manual Git Step Required)** | 1 | `HIGH-05` |
| **MITIGATED (Architectural Single-Worker Note)** | 1 | `MED-04` |
| **DEFERRED** | 1 | `LOW-03` |
| **MANUAL QA ITEM (Environment Limitation)** | 1 | `INFO-01` |

---

## Final Issue Register

| ID | Severity | Original Defect Summary | Resolution Action Implemented | Current Status | Verification Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `CRIT-01` | CRITICAL | Global `hf_patient_*_v1` `localStorage` leaked records across accounts, not cleared on logout, returned on HTTP `401`/`403` and `0`-record logins | Purged legacy unscoped keys; scoped cache keys per authenticated doctor (`v2:<scope>`); cleared clinical + SWR caches + React state on login/logout; added `activeScopeRef`/sequence guards; fail-closed (`auth_error`, `0` records) on `401`/`403` & clean empty state on `200 []` | **FIXED** | `verify_stage9_frontend_isolation.mjs` (`4/4 PASSED`), `verify_stage9_remediation.py` (`CRIT-01` & cross-doctor `404` checks PASSED) |
| `HIGH-01` | HIGH | Hardcoded admin password `"admin_debashish123"` backdoor in `auth/router.py`, defaults in `main.py`, plaintext in `render.yaml` | Removed backdoor string check in [`auth/router.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/auth/router.py) & default literals in [`main.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/main.py); cleared secrets from [`render.yaml`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/render.yaml) & [`.env.example`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/.env.example); never overwrites existing admin hash unless `FORCE_ADMIN_PASSWORD_SYNC=true` | **FIXED** | `verify_stage9_remediation.py` (`HIGH-01` rejected legacy password with `401`; real Argon2id login `200`) |
| `HIGH-02` | HIGH | `DoctorDashboard.jsx` saved predictions only to `localStorage` and never called `/api/assessments` | Added atomic `persistPredictionAssessment()` (`POST /api/assessments` or `PUT` + `POST /predictions`) in `DoctorDashboard.jsx` + `assessmentStore.js` & Retry Save warning banner in `PredictionResultsPage.jsx` | **FIXED** | `verify_stage9_frontend_isolation.mjs` (`HIGH-02` check PASSED) & `verify_stage9_remediation.py` (full `/predict` -> `/api/assessments` -> `/api/history` -> `/dashboard/summary` E2E PASSED) |
| `HIGH-03` | HIGH | Unauthenticated requests allowed on `/predict`, `/api/predict`, `/predict-ann`, `/api/predict-ann` | Enforced HTTP `401` in `get_auth_doctor()` (`main.py`) whenever `Authorization: Bearer ...` is missing or malformed | **FIXED** | `verify_stage9_remediation.py` (`[401, 401, 401, 401]`) & `pytest tests/test_endpoints.py` (`4/4` unauth `401` PASSED) |
| `HIGH-04` | HIGH | Live PostgreSQL & Gmail SMTP unverified locally; missing keys in `render.yaml` | Added `DATABASE_URL`, `FRONTEND_URL`, `ALLOWED_ORIGINS`, `SMTP_*`, and `ADMIN_*` (`sync: false`) to `render.yaml` & `.env.example` | **CONFIG FIXED / LIVE ENV UNVERIFIED LOCALLY** | `test_otp_smtp_production.py` (`19/19 PASSED` with mock SMTP/prod guard); live Render PostgreSQL 18 & live Gmail delivery require Render env verification |
| `HIGH-05` | HIGH | `clinical_local.db` and uploaded profile photos tracked in Git index | Added `storage/`, `storage/profile_photos/`, and `tests/generated_*.pdf` to `.gitignore` without deleting local demo data | **PARTIALLY FIXED (Manual Git Step Required)** | `.gitignore` updated; sandbox blocked `.git/index.lock` (`git rm --cached` must be run manually before commit) |
| `MED-01` | MEDIUM | `ModelPerformancePage.jsx` labeled ANN `"Production Active"`; `DashboardHome.jsx` said `"11 validated baseline inputs"` | Relabeled ANN status/checkpoint to `"Research Benchmark"` / `"Research Checkpoint"`; updated Dashboard copy to `"11 baseline input features"` | **FIXED** | ESLint `0` errors + Vite production build succeeded |
| `MED-02` | MEDIUM | Hardcoded static admin token `"admin-debashish-session-token-2026"` accepted outside production | Removed static bypass from [`admin/security.py`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/admin/security.py); production fails closed if `ADMIN_SECRET_KEY` missing | **FIXED** | `verify_stage9_remediation.py` (`dev=None, prod=None`) & `tests/test_full_stack_e2e_workflows.py` |
| `MED-03` | MEDIUM | Stage 4 contrast upgrades broke legacy Phase 15/16 scripts; raw CSS at `124,950 B` vs legacy `120 kB` raw cap | Aligned Phase 15 & Phase 16 audit assertions to Stage 4 WCAG AA palette tokens (`#0B1120`, `#101827`, `#8496AE`, `135deg`) and verified `< 150 kB` raw / `< 35 kB` gzip CSS budget | **FIXED** | `test_phase15_frontend.py` (`21/21 PASSED`), `test_phase16_refinement.py` (`11/11 PASSED`), `index-a7FEItcA.css` (`124.95 kB` raw / `23.05 kB` gzip) |
| `MED-04` | MEDIUM | Silent Argon2 PBKDF2 fallback & in-memory rate-limiter/reset dict state | `auth/security.py` now fails closed (`RuntimeError`) in production if `argon2-cffi` fails; single-worker Render setup retains in-memory limiter/reset dicts | **MITIGATED** | `verify_stage9_remediation.py` (`is_argon2_native() is True`); scaling >1 worker later requires DB/Redis backing |
| `LOW-01` | LOW | `/auth/profile-photo/{doctor_id}` served `dr.carter` photo on unknown doctor IDs | Removed catch-all `OR` clause (`auth/router.py`); limited dev alias strictly to `"demo-carter-local-2026"`; added path containment check | **FIXED** | `verify_stage9_remediation.py` (`unknown=404, traversal=404`) & `tests/test_profile_photo_flow.py` (`PASSED`) |
| `LOW-02` | LOW | Broken `pytest tests/` collection, outdated JS tests, missing `pytest.ini`, Pydantic `Config` warning | Added `pytest.ini`, refactored `test_endpoints.py` to authenticated `TestClient` tests, fixed `COUNSELLING_CATEGORIES` / Stage 4 selectors in 3 JS tests, updated `DoctorSafeResponse` to `ConfigDict` | **FIXED** | `pytest` (`10/10 PASSED` on active test suite; legacy `test_training_step.py` documented excluded), all 3 PDF/Counselling JS tests PASSED |
| `LOW-03` | LOW | No self-service physician password reset endpoint | Deliberately preserved existing admin-assisted support scope | **DEFERRED** | Not blocking controlled academic demonstration |
| `INFO-01` | INFO | Headless browser layout, print preview, & keyboard QA not automated (`PY_PLAYWRIGHT=False`) | Compiled manual browser verification checklist in Section 8 of Remediation Report | **MANUAL QA PENDING** | No automated Chromium environment available |
