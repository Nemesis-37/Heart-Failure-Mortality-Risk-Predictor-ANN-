# Security and Codebase Audit Summary

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Scope:** Consolidated security controls, database isolation, and Stage 9–10 remediation summary.

---

## 1. Authentication & Authorization Controls

- **Password Hashing (`auth/security.py`):** Native Argon2id (`time_cost=2`, `memory_cost=65536`, `parallelism=1`, `hash_len=32`). Production mode fails closed if `argon2-cffi` is absent.
- **Session Management (`auth/session_service.py`):** JWT access tokens + rotating refresh tokens backed by `clinical.DoctorSessions`, login rate limiting, and explicit logout revocation.
- **Admin Security (`admin/security.py`):** Separate HMAC-SHA256 admin session tokens (`ADMIN_SECRET_KEY`). Legacy static admin token bypasses are removed across all environments.
- **Production Demo Lockout (`auth/router.py`):** Demo credential bypass (`dr.carter@hospital.org`) is strictly disabled when `APP_ENV=production` or running on Render.
- **Endpoint Protection (`main.py`, `clinical/router.py`, `admin/router.py`):** `/predict`, `/predict-ann`, `/assessments`, `/history`, and `/dashboard/*` require `Depends(get_auth_doctor)` or `Depends(get_current_doctor)`; `/admin/*` endpoints require `Depends(get_current_admin)`.

---

## 2. Multi-Doctor Data Isolation (IDOR & Cache Safety)

- **Backend Ownership (`clinical/router.py`):** `_get_owned_assessment_or_404()` derives `doctor_id` solely from the verified JWT and returns HTTP `404` for missing or cross-doctor records, preventing ID enumeration.
- **Frontend Cache Isolation (`frontend/src/services/assessmentStore.js`, `utils/swrCache.js`):**
  - `localStorage` and SWR caches are scoped strictly by `doctorId` (`hf_patient_assessments_v2:{doctorId}`).
  - Legacy unscoped keys (`hf_patient_assessments_v1`) are purged automatically.
  - On HTTP `401` or `403`, `queryBackendAssessments()` and `queryBackendHistory()` fail closed (`source: 'auth_error'`, `records: []`) without falling back to cached data.
  - `handleLogout()` in `App.jsx` clears all auth tokens, SWR caches, and clinical local caches.

---

## 3. Database & Git Hygiene

- **Database Engine (`backend/database/config.py`):** Canonical PostgreSQL engine (`clinical` schema, Alembic head `20261123_06`) with development-only SQLite fallback (`clinical_local.db` when `ALLOW_SQLITE_OFFLINE=true`). SQLite fallback is strictly disabled in production.
- **SQL Server Removal:** All active `pyodbc` / ODBC / SQL Server connection code has been removed. Only benign SQLAlchemy dialect keyword `mssql_where` (`models.py:77`) and immutable historical `if dialect == "mssql"` migration guards (`alembic/versions/01, 02, 03, 05`) remain.
- **Git Hygiene (S10-01):** `backup_final_viva/*`, `clinical_local.db`, and `storage/profile_photos/` were untracked via `git rm --cached`, and `.env` is ignored via `.gitignore:22`. *(Any credentials previously in `.env.bak` require rotation.)*
