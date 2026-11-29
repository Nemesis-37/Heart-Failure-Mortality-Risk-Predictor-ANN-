# Final Repository Guide — CardioPredict

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Audience:** Academic Examiners, Reviewers & Future Maintainers

---

## 1. How to Run Locally

```powershell
# Terminal 1: FastAPI Backend (port 8000)
.\venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2: React Vite Frontend (port 5173)
cd frontend
npm run dev
```

Or launch both together on Windows with `.\run_project.bat` or `.\run_project.ps1`.

---

## 2. How to Run Verification Suites

```powershell
# Pytest suite (endpoint auth & profile photo flow)
.\venv\Scripts\python.exe -m pytest tests/ -v

# Standalone backend, ML, and full-stack workflow suites
.\venv\Scripts\python.exe tests\backend\test_unified_auth.py
.\venv\Scripts\python.exe tests\backend\test_admin_directory_and_dashboard.py
.\venv\Scripts\python.exe tests\ml\test_ann_prediction.py
.\venv\Scripts\python.exe tests\integration\test_full_stack_e2e_workflows.py

# Frontend lint, typecheck, and production build
cd frontend
npm run lint
npx tsc --noEmit
npm run build
```

---

## 3. Where Key Evidence Lives

- **Presentation Deck & Runbook:** `docs/presentation/PROJECT_PRESENTATION.md`, `DEMO_RUNBOOK.md`, `MODEL_EXPLANATION.md`, `PROJECT_ARCHITECTURE.md`, `PROJECT_LIMITATIONS.md`
- **Architecture Diagrams:** `docs/architecture/`
- **Technical Specs & Audits:** `docs/technical/API_DOCUMENTATION.md`, `MODEL_CARD.md`, `UI_UX_DESIGN_SUMMARY.md`, `SECURITY_AND_CODEBASE_AUDIT.md`, `FINAL_CODEBASE_STRUCTURE.md`, `FINAL_CLEANUP_REPORT.md`
- **ML Evaluation & Plots:** `results/FINAL_MODEL_EVALUATION_REPORT.md`, `results/FINAL_METHODOLOGICAL_LIMITATIONS.md`, `results/model_evaluation/`, `results/ann_experiments/`, `results/calibration/`, `results/explainability/`, `results/plots/`
