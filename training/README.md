# `training/` — Offline Model Training, Validation & Research Experiments

This directory contains offline machine-learning evaluation, cross-validation, threshold/calibration studies, and artifact generation scripts. **None of these scripts are imported or executed by the production FastAPI web server** (`main.py` loads pre-trained files directly from `models/`).

> [!CAUTION]
> Production artifacts in [`models/`](../models/README.md) are frozen. Do not overwrite runtime artifacts unless explicitly re-validating the entire clinical release suite.

---

## Folder Structure

```
training/
├── compare_models.py                     # Combines LR & ANN 5-fold CSV summaries -> results/model_comparison.csv
├── logistic_regression/                  # Production baseline training, CV & calibration analysis
│   ├── logistic_cross_validation.py      # Stratified 5-fold CV for Logistic Regression
│   ├── train.py                          # Full LR CV diagnostics, ROC/PR/confusion matrices
│   ├── calibration_analysis.py           # Reliability curve & Brier score analysis for LR
│   └── save_model.py                     # Fits LR pipeline on full 299-patient dataset & saves models/*.joblib
├── ann/                                  # PyTorch MLP benchmark training & tuning
│   ├── ann_cross_validation.py           # Stratified 5-fold CV for HeartFailureANN (models/ann_model.py)
│   ├── train_ann.py                      # Trains & exports PyTorch ANN benchmark artifacts (models/ann_model.pth)
│   ├── tune_ann.py                       # Hyperparameter exploration across hidden layers/regularization
│   └── tune_threshold.py                 # Decision-threshold sensitivity analysis on CV probabilities
└── experiments/                          # Historical architecture & optimization ablation studies
    ├── phase2_optimization.py            # Phase 2 architecture & regularization experiments
    ├── phase3_optimization.py            # Phase 3 feature/optimization study
    ├── phase7_wide_deep_optimization.py  # Wide & Deep ablation study
    └── phase8_lbfgs_ablation_calibration.py # L-BFGS solver & calibration ablation study
```

---

## Execution Conventions

- All scripts use the dataset at `dataset/heart_failure_clinical_records_dataset.csv` and explicitly drop `["DEATH_EVENT", "time"]` before training or cross-validation to preserve the leakage-free 11-feature contract.
- Evaluation scripts resolve the repository root dynamically (`parents[2]` for scripts inside subdirectories, `parent.parent` for `compare_models.py`) and write diagnostic tables/plots under `results/`.
- Run any script from the repository root with the virtual environment activated:

```bash
python training/compare_models.py
python training/logistic_regression/logistic_cross_validation.py
python training/ann/ann_cross_validation.py
```
