# Final Codebase Structure — CardioPredict

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Date:** 2026-11-29  
**Total Repository Files (excluding `node_modules`, `.git`, `venv`, `dist`, caches):** 622 (reduced from 810)

---

## Directory Tree & Folder Responsibilities

```text
CardioPredict/
├── main.py                      # FastAPI entrypoint, lifespan admin seeding, /health, /predict, /predict-ann, SPA mount
├── README.md                    # Top-level project overview, setup, API summary, and doc links
├── requirements.txt             # Production Python dependencies
├── render.yaml                  # Render.com deployment blueprint
├── render-build.sh              # Render build script (frontend Vite build + Python deps)
├── alembic.ini                  # Alembic migration configuration
├── pytest.ini                   # Pytest discovery settings
├── .gitignore                   # Excludes .env, venv, node_modules, storage/, clinical_local.db
├── .python-version              # Target Python runtime version
├── run_project.bat / .ps1       # Local dual-process dev launchers (FastAPI + Vite)
├── migrate_to_postgres.bat      # Windows PostgreSQL migration + verification launcher
├── skills-lock.json             # Agent/environment skill lockfile
│
├── auth/                        # Physician registration, Email OTP, Argon2id hashing, JWT + refresh sessions, profile photos
├── admin/                       # Admin HMAC-SHA256 auth, doctor directory, credential approval, activity & model metrics
├── clinical/                    # IDOR-protected patient assessments CRUD, prediction recording, history & dashboard APIs
├── backend/
│   └── database/                # Canonical SQLAlchemy engine, PostgreSQL/SQLite fallback config, and 6 ORM models
├── alembic/
│   └── versions/                # Immutable schema migration history (20261114_01 through 20261123_06 head)
├── models/                      # Frozen production LR pipeline, research ANN weights, 11-feature order, lr_explainer.py, metrics.py
├── training/
│   ├── logistic_regression/     # Offline LR training, 5-fold CV, calibration analysis, and model export
│   ├── ann/                     # Offline ANN training, 5-fold CV, tuning, and threshold scripts
│   └── experiments/             # Reproducible ablation & optimization experiment scripts
├── data/                        # Dataset validation and preprocessing helpers
├── dataset/                     # UCI / Faisalabad Heart Failure dataset (299 rows, 96 death events)
├── frontend/                    # React 18 + Vite 6 + Tailwind CSS v4 clinical web console (Neural Pulse UI)
├── scripts/                     # Essential DB migration, admin provisioning, artifact & PostgreSQL verification scripts
├── tests/
│   ├── backend/                 # FastAPI endpoint, auth, admin directory, and profile photo tests
│   ├── frontend/                # Counselling UI & PDF generation/filtering tests
│   ├── integration/             # Full-stack end-to-end clinical workflow suites
│   └── ml/                      # ANN inference sanity verification
├── docs/
│   ├── architecture/            # System, auth, DB ERD, deployment, training, and inference Mermaid diagrams
│   ├── presentation/            # 15-min presentation outline, runbook, limitations, viva Q&A, manual browser QA, readiness
│   └── technical/               # API docs, model card, security/UI summaries, and final cleanup guides
├── results/
│   ├── model_evaluation/        # 5-fold CV summaries, baseline comparison, feature correlations
│   ├── ann_experiments/         # ANN tuning folds, ablation, and reconciled LR vs ANN comparison
│   ├── calibration/             # Calibration curves, ECE bins, and calibration analysis
│   ├── explainability/          # Exact log-odds explainability report, perturbation CSV & summary JSON
│   ├── plots/                   # Essential ROC, PR, calibration, confusion matrix, perturbation & feature plots
│   ├── FINAL_MODEL_EVALUATION_REPORT.md
│   ├── FINAL_METHODOLOGICAL_LIMITATIONS.md
│   └── STAGE_10_FINAL_ISSUE_REGISTER.md
└── storage/                     # Runtime physician medical documents and profile photos (excluded from Git)
```
