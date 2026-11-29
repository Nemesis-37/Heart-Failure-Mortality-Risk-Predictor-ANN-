# `models/` — Frozen Runtime Model Artifacts & Explainability

This directory stores the **pre-trained runtime ML artifacts** and model definitions loaded by the FastAPI inference service (`main.py`).

> [!IMPORTANT]
> Production and benchmark model artifacts are **frozen**. Do not modify, retrain, overwrite, or change the feature order/threshold without a formal clinical validation review.

---

## Inventory & Roles

| File | Role | Status |
| :--- | :--- | :--- |
| `logistic_regression_pipeline.joblib` | Fitted `StandardScaler` + `LogisticRegression(max_iter=2000, random_state=42)` production pipeline (`0.50` decision threshold) | **Production (Primary)** |
| `feature_names.joblib` | Exact ordered list of the 11 runtime input features (excludes leakage-prone `time` column and target `DEATH_EVENT`) | **Production (Primary)** |
| `logistic_model.py` | Pipeline factory (`create_logistic_model()`) used during training and serialization | Production Definition |
| `lr_explainer.py` | Exact log-odds feature contribution explainer reconstructing `pipeline.decision_function(X)[0]` as `intercept + sum_i(((x_i - mean_i) / scale_i) * coef_i)` | **Production Explainability** |
| `ann_model.py` | PyTorch `HeartFailureANN` architecture (`11 -> 64 -> 32 -> 1` MLP with ReLU + `Dropout(0.2)` returning raw logits; `predict_proba()` applies `torch.sigmoid`) | Research Benchmark |
| `ann_model.pth` | Trained PyTorch `state_dict` checkpoint | **Research Benchmark (`/predict-ann`)** |
| `ann_scaler.joblib` | Fitted `StandardScaler` paired with `ann_model.pth` | Research Benchmark |
| `ann_feature_names.joblib` | 11-feature order verified for ANN inference | Research Benchmark |
| `metrics.py` | Verified 5-fold stratified cross-validation summary constants (`VERIFIED_LR_METRICS`, `VERIFIED_ANN_METRICS`) | Benchmark Reference |

---

## Verified 5-Fold Stratified CV Performance (`models/metrics.py`)

| Metric | Logistic Regression (Production) | Artificial Neural Network (Benchmark) |
| :--- | :---: | :---: |
| Accuracy | 75.6045% | 74.5989% |
| Precision | 67.5469% | 63.5128% |
| Sensitivity (Recall) | 48.1053% | 47.1053% |
| Specificity | 88.6707% | 87.6707% |
| F1-Score | 55.7555% | 53.9706% |
| AUROC | 77.1713% | 75.6756% |

Logistic Regression remains the primary clinical model because it outperforms the ANN across AUROC, F1-score, accuracy, precision, sensitivity, and specificity while offering direct log-odds interpretability via `lr_explainer.py`.

---

## Clinical Boundaries

- **11-Feature Input Contract**: `age`, `anaemia`, `creatinine_phosphokinase`, `diabetes`, `ejection_fraction`, `high_blood_pressure`, `platelets`, `serum_creatinine`, `serum_sodium`, `sex`, `smoking`. Follow-up `time` is deliberately excluded to prevent data leakage.
- **No Unsupervised Threshold Changes**: Production predictions classify positive (`1`) at `predicted_probability >= 0.50`.
- **Advisory Only**: Model predictions are non-diagnostic academic research aids intended only to support qualified clinical judgment.
