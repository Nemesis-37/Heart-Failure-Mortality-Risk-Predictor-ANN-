# `tests/` — Automated Test Suites

The CardioPredict test suite is organized by architectural layer:

```
tests/
├── conftest.py                                    # Shared pytest root path bootstrap
├── backend/                                       # API, auth, RBAC, profile photo & admin tests
│   ├── test_endpoints.py                          # /predict & /predict-ann auth, admin token & validation pytest suite
│   ├── test_unified_auth.py                       # Unified doctor/admin login role routing verification
│   ├── test_admin_directory_and_dashboard.py      # Admin verification directory & dashboard stats suite
│   └── test_profile_photo_flow.py                 # Physician profile photo upload & retrieval pytest suite
├── ml/                                            # ML & ANN artifact compatibility checks
│   └── test_ann_prediction.py                     # Standalone PyTorch ANN loading & inference smoke test
├── frontend/                                      # Node.js / ESM UI & PDF generation checks
│   ├── test_counselling_enhancements.js           # Counselling page clinical layout assertions
│   ├── test_pdf_exclusion_filtering.js            # Topic exclusion filtering verification
│   └── test_pdf_generation_complete.js            # End-to-end counselling PDF blob generation check
└── integration/                                   # Multi-step full-stack backend/clinical E2E suites
    ├── test_full_stack_e2e_workflows.py           # Core E2E Workflows A-E (auth, assessments, predictions, security fences)
    ├── test_phase7_and_phase8_journeys.py         # Full Doctor & Admin multi-step user journeys
    └── test_phase9_e2e_integration.py             # FastAPI TestClient 13-point health, IDOR & ML parity integration suite
```

---

## Running Tests

### Pytest Suite (Recommended Core API & Integration)
```bash
pytest tests/ -v
```

### Individual Suites
```bash
# Backend & integration scripts
python tests/backend/test_unified_auth.py
python tests/backend/test_admin_directory_and_dashboard.py
python tests/integration/test_full_stack_e2e_workflows.py
python tests/integration/test_phase7_and_phase8_journeys.py
python tests/integration/test_phase9_e2e_integration.py

# ML artifact verification
python tests/ml/test_ann_prediction.py

# Frontend Node.js verification scripts
node tests/frontend/test_counselling_enhancements.js
node tests/frontend/test_pdf_exclusion_filtering.js
node tests/frontend/test_pdf_generation_complete.js
```

Additional focused audit scripts (including UI/UX regression suites, SMTP/OTP tests, and Stage 9 security audit scripts) live under `scripts/` and the repository root (`verify_*.py`, `verify_*.mjs`).
