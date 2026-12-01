# CardioPredict — Heart Failure Mortality Risk Predictor

A full-stack clinical decision-support prototype for estimating **heart failure mortality risk** at the time of clinical assessment, built with **FastAPI**, **SQLAlchemy / PostgreSQL**, **scikit-learn**, **PyTorch**, and **React (Vite + Tailwind CSS)** featuring the **Neural Pulse** clinical interface.

> [!CAUTION]
> **Clinical Disclaimer:** CardioPredict is an academic research and clinical decision-support prototype. It is **not** a diagnostic medical device, must not replace qualified physician judgment, and must never be used as the sole basis for treatment or discharge decisions.

render deploy link - https://heart-failure-mortality-risk-predictor.onrender.com/
render admin login - mail address: debashish.g333@gmail.com  , password: admin_debashish123
---
vultr deploy link - http://45.77.25.166,
vultr admin login - mail address: debashish.g333@gmail.com  ,  password: YOUR_ADMIN_PASSWORD

NOTE: Account Registration & Email OTP: You can create a physician account using your own email address — a real 6-digit OTP verification code will be sent directly to your email inbox (please check your Spam / All Mail folder if you do not see it in Primary).  

## 1. Project Overview

Heart failure outcomes vary markedly across clinical biomarkers and comorbidities. CardioPredict accepts **11 routine baseline clinical features** collected at admission/assessment and produces a calibrated mortality probability estimate rather than relying on arbitrary categorical heuristics:

- **Primary Production Model:** scikit-learn Logistic Regression pipeline (`StandardScaler` + `LogisticRegression`) with **exact patient-level log-odds feature contributions** (`models/lr_explainer.py`).
- **Research Benchmark Model:** PyTorch Artificial Neural Network (`HeartFailureANN`) exposed on `/predict-ann` for comparative academic evaluation.
- **Role-Based Clinical Portal:** Secure physician registration with Email OTP verification, administrator credential approval, patient assessment management, and longitudinal prediction tracking.

---

## 2. Core Features

- **Unified Physician & Admin Authentication:** Email/password authentication backed by Argon2id hashing, role-scoped JWT tokens (`auth/session_service.py`, `admin/security.py`), login rate limiting, and session refresh/logout.
- **Email OTP & Credentialing Workflow:** 6-digit SMTP Email OTP identity verification followed by hospital administrator approval/rejection of medical council credentials (`storage/medical_documents/`).
- **Patient Assessments & IDOR Protection:** Full assessment CRUD (`/assessments`) strictly scoped to `current_doctor.doctor_id`, paired with atomic prediction recording and doctor-specific analytics (`/dashboard/*`, `/history`).
- **Explainable ML Risk Console:** Real-time Logistic Regression (`0.50` decision threshold) probability, log-odds contribution waterfall, decision-threshold distance, and PyTorch ANN side-by-side comparison.
- **Counselling & Printable Clinical Summaries:** Structured heart-health guidance and client-side PDF export (`frontend/src/utils/`).
- **Neural Pulse Design System:** Obsidian dark & Clinical Frost light themes built with Tailwind CSS v4, responsive navigation, keyboard command palette, and accessible form validation.

---

## 3. Repository Architecture

```
.
├── main.py                      # FastAPI application entrypoint, ML inference & static SPA serving
├── auth/                        # Physician registration, Email OTP, JWT auth, profile photos
├── admin/                       # Hospital admin directory, credential approval & analytics APIs
├── clinical/                    # IDOR-protected patient assessments, predictions & dashboard APIs
├── backend/
│   └── database/                # Canonical SQLAlchemy engine config, PostgreSQL/SQLite fallback & ORM models
├── alembic/                     # Database schema migrations
├── models/                      # Frozen production LR & benchmark ANN artifacts + lr_explainer.py + README
├── training/                    # Offline LR training/CV, ANN training/tuning & ablation studies + README
├── data/                        # Dataset quality inspection & preprocessing helpers
├── dataset/                     # UCI heart_failure_clinical_records_dataset.csv (299 patients)
├── frontend/                    # React 18 + Vite 6 + Tailwind CSS v4 clinical web application
├── scripts/                     # Standalone audit, provisioning, migration & regression scripts
├── tests/                       # Organized pytest, ML, frontend & integration test suites + README
├── docs/                        # System architecture diagrams & technical specifications
├── results/                     # Saved evaluation metrics, calibration plots & audit reports
├── requirements.txt             # Production Python dependencies
├── render.yaml / render-build.sh# Render.com deployment & frontend+backend build script
└── run_project.bat / .ps1       # Local dual-process dev launcher (FastAPI + Vite)
```

---

## 4. Tech Stack

- **Backend & API:** FastAPI `0.115.8`, Uvicorn, Pydantic v2, SQLAlchemy `2.0.38`, Alembic `1.14.1`
- **Database:** PostgreSQL (`psycopg2-binary`, `clinical` schema) with automatic SQLite offline fallback (`clinical_local.db`) in development when enabled
- **Security:** `argon2-cffi` password hashing, HMAC-SHA256 signed JWT tokens, role-separated dependencies
- **Machine Learning:** `scikit-learn >= 1.6.1`, `torch 2.6.0`, `numpy`, `pandas`, `scipy`, `joblib`
- **Frontend:** React `18.3.1`, Vite `6.0.0`, Tailwind CSS `4.3.0`, TypeScript compiler checks (`tsc --noEmit`), ESLint, `lucide-react`, `motion`

---

## 5. Machine Learning & Model Performance

All models exclude the follow-up `time` column to prevent target leakage and operate strictly on **11 clinical inputs**:
`age`, `anaemia`, `creatinine_phosphokinase`, `diabetes`, `ejection_fraction`, `high_blood_pressure`, `platelets`, `serum_creatinine`, `serum_sodium`, `sex`, and `smoking`.

Verified 5-fold stratified cross-validation metrics (`models/metrics.py`):

| Metric | Logistic Regression (Production) | Artificial Neural Network (Benchmark) |
| :--- | :---: | :---: |
| Accuracy | 75.60% | 74.60% |
| Precision | 67.55% | 63.51% |
| Sensitivity (Recall) | 48.11% | 47.11% |
| Specificity | 88.67% | 87.67% |
| F1-Score | 55.76% | 53.97% |
| AUROC | 77.17% | 75.68% |

- See [`models/README.md`](models/README.md) for artifact inventory and `lr_explainer.py` math details.
- See [`training/README.md`](training/README.md) for offline training, cross-validation, and experiment scripts.

---

## 6. Database Architecture

- **Production / Standard Local:** PostgreSQL using schema `clinical` across six core tables (`Administrators`, `Doctors`, `DoctorSessions`, `EmailOTP`, `Assessments`, `Predictions`), managed via Alembic (`alembic/`).
- **Development Fallback:** When `APP_ENV=development`, `ALLOW_SQLITE_OFFLINE=true`, and local PostgreSQL is unavailable, `backend/database/config.py` transparently falls back to `clinical_local.db` (`schema_translate_map={"clinical": None}`).
- **Production Enforcement:** When `APP_ENV=production`, SQLite fallback is strictly forbidden and a valid PostgreSQL `DATABASE_URL` is required.
- **Data Migration Utility:** `scripts/migrate_to_postgresql.py` (or `migrate_to_postgres.bat`) copies local SQLite records idempotently to PostgreSQL.

---

## 7. Environment Configuration

Copy `.env.example` to `.env` before running locally (never commit `.env`):

| Variable | Purpose |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL SQLAlchemy connection string (or `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`) |
| `DB_POOL_SIZE`, `DB_MAX_OVERFLOW`, `DB_POOL_TIMEOUT`, `DB_POOL_RECYCLE` | SQLAlchemy PostgreSQL connection pool parameters |
| `APP_ENV`, `ALLOW_SQLITE_OFFLINE`, `PORT` | Runtime environment (`development` / `production`), offline SQLite toggle, and API port (`8000`) |
| `JWT_SECRET_KEY`, `ADMIN_SECRET_KEY` | Distinct signing secrets for physician and administrator session tokens |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_USERNAME`, `ADMIN_FULL_NAME`, `ADMIN_RECOVERY_EMAIL` | Configured initial administrator account settings |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USE_TLS`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME` | SMTP gateway settings for Email OTP verification |
| `ALLOWED_ORIGINS`, `FRONTEND_URL` | CORS origin allowlist for deployed frontend domains |

---

## 8. Local Development Setup

### Prerequisites
- Python `3.11+`
- Node.js `18+` & `npm`
- PostgreSQL (optional locally if running with `ALLOW_SQLITE_OFFLINE=true`)

### Quick Start
1. **Backend dependencies:**
   ```bash
   python -m venv venv
   # Windows PowerShell: .\venv\Scripts\Activate.ps1
   # Linux/macOS: source venv/bin/activate
   pip install -r requirements.txt
   ```
2. **Frontend dependencies:**
   ```bash
   cd frontend
   npm install
   cd ..
   ```
3. **Start both services:**
   - **Windows one-click:** run `run_project.bat` or `.\run_project.ps1`
   - **Manual terminals:**
     ```bash
     python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
     ```
     ```bash
     cd frontend && npm run dev
     ```
4. **Access the application:**
   - **Clinical Web UI:** `http://localhost:5173`
   - **FastAPI Interactive Docs:** `http://127.0.0.1:8000/docs`

---

## 9. Production Build & Render Deployment

Render deployments are configured via `render.yaml` and `render-build.sh`:

- **Build command:** `bash render-build.sh` (installs frontend packages, compiles production assets into `frontend/dist/`, upgrades `pip`, and installs `requirements.txt`).
- **Start command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`.
- FastAPI serves the compiled `frontend/dist` SPA directly for single-origin deployment while maintaining CORS rules for external `ALLOWED_ORIGINS`.

---

## 10. Running Tests & Quality Checks

### Backend & Full-Stack Pytest Suite
```bash
pytest tests/ -v
```

### Frontend Verification
```bash
cd frontend
npm run lint
npm run typecheck
npm run build
```

See [`tests/README.md`](tests/README.md) for standalone backend, ML, Node.js PDF, and multi-step integration test commands.

---

## 11. API Endpoint Summary

All core API routes are available both at root paths and under `/api/*` aliases:

- **Health:** `GET /health`, `GET /db-health`, `GET /health/db`
- **Prediction:** `POST /predict` (Logistic Regression + feature contributions), `POST /predict-ann` (PyTorch ANN benchmark)
- **Authentication (`/auth/*`):** `/register`, `/register-json`, `/verify-email-otp`, `/resend-otp`, `/login`, `/refresh`, `/logout`, `/me`, `/profile-photo`, `/profile-photo/{doctor_id}`
- **Clinical Workspace:** `/assessments`, `/assessments/{assessment_id}`, `/assessments/{assessment_id}/predictions`, `/history`, `/dashboard/summary`, `/dashboard/recent-assessments`, `/dashboard/recent-predictions`, `/dashboard/prediction-distribution`, `/dashboard/model-usage`, `/dashboard/stats`
- **Admin Governance (`/admin/*`):** `/login`, `/overview`, `/recent-activity`, `/doctor-activity`, `/doctors`, `/doctors/pending`, `/doctors/{doctor_id}`, `/doctors/{doctor_id}/approve`, `/doctors/{doctor_id}/reject`, `/doctors/{doctor_id}/document`, `/model-performance`, `/forgot-password`, `/verify-reset-otp`, `/reset-password`

---

## 12. Limitations & Governance Notes

- **Dataset Size:** Trained on 299 retrospective clinical records (`dataset/heart_failure_clinical_records_dataset.csv`); external multi-center prospective validation is required prior to any clinical deployment.
- **Frozen Model Integrity:** Production Logistic Regression weights (`models/logistic_regression_pipeline.joblib`), ANN weights (`models/ann_model.pth`), and the `0.50` threshold remain frozen across codebase maintenance stages.
- **No Committed Secrets:** Runtime secrets belong exclusively in `.env` or hosting environment configuration (excluded via `.gitignore`).

---

## 13. Academic & Technical Documentation

- [`models/README.md`](models/README.md) — Production & benchmark ML artifact inventory and log-odds math explanation
- [`training/README.md`](training/README.md) — Offline cross-validation, model training, and experiment archive guide
- [`tests/README.md`](tests/README.md) — Organized backend, ML, frontend, and integration test guide
- [`docs/`](docs/) — Architecture diagrams (`docs/architecture/`), presentation deck & guides (`docs/presentation/`), and technical specifications (`docs/technical/`)
- [`results/`](results/) — Final model evaluation (`FINAL_MODEL_EVALUATION_REPORT.md`), methodological limitations (`FINAL_METHODOLOGICAL_LIMITATIONS.md`), calibration, explainability, and plots
