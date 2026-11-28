# STAGE 8 — PRE-IMPLEMENTATION DATA CONTRACT & UI AUDIT

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Stage:** 8 — Patient Assessments & Prediction History  
**Date:** 2026-11-29  
**Audit Scope:** `PatientAssessmentsPage.jsx`, `PredictionHistoryPage.jsx`, `assessmentStore.js`, `clinical/router.py`, `apiConfig.js`, `App.jsx`, `components/ui/Table.tsx`, `PageHeader.tsx`, `ClinicalInput.tsx`

---

## 1. Backend API Endpoints & Data Contracts

All endpoints under `/api` are protected by `get_current_doctor` (`clinical/router.py`), deriving `doctor_id` strictly from the verified JWT Bearer token and scoping queries to `Assessment.doctor_id == current_doctor.doctor_id` (returning HTTP `404` on missing or cross-doctor resources to prevent IDOR enumeration).

### A. Patient Assessments (`GET /api/assessments`)
- **Handler:** [`list_doctor_assessments`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/clinical/router.py#L349-L391)
- **Supported Query Parameters:**
  - `page: int = 1` (1-indexed page number; values `< 1` normalized to `1`)
  - `limit: int = 20` (page size; values `< 1` normalized to `20`)
  - `patient_reference: Optional[str] = None` (alias `search`: case-insensitive `ILIKE %term%` on patient reference column)
- **Ordering:** Fixed `Assessment.created_at.desc()` (newest first).
- **Response Format:** Flat JSON array `List[AssessmentOut]` (no `{ items, total, total_pages }` wrapper).
- **Exact Fields in `AssessmentOut`:**
  - Identifiers: `assessment_id`, `id`, `doctor_id`, `patient_reference`, `patient_reference_id`, `assessment_code`
  - 11 Biomarkers (`time` excluded): `age`, `anaemia`, `creatinine_phosphokinase`, `diabetes`, `ejection_fraction`, `high_blood_pressure`, `platelets`, `serum_creatinine`, `serum_sodium`, `sex`, `smoking`
  - Snapshot Prediction Fields (nullable): `selected_model`, `predicted_class`, `predicted_probability`
  - Timestamps: `created_at`, `updated_at`
- **Other Assessment Endpoints Present:**
  - `GET /api/assessments/{assessment_id}` → single `AssessmentOut` (`404` on unauthorized/missing)
  - `POST /api/assessments` → `AssessmentOut` (`201 Created`)
  - `PUT /api/assessments/{assessment_id}` → `AssessmentOut` (`200 OK`)
  - `DELETE /api/assessments/{assessment_id}` → `{ status, message, assessment_id }` (`200 OK`)
  - `GET /api/dashboard/summary` → `DashboardSummaryOut` (provides `total_assessments` and `total_predictions`)

### B. Prediction History (`GET /api/history`)
- **Handler:** [`list_prediction_history`](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure Mortality%20Risk%20Predictor/clinical/router.py#L887-L925)
- **Supported Query Parameters:** None (`current_doctor` + `db` only). Returns all predictions joined with `Assessment` for the authenticated physician, ordered `Prediction.created_at.desc()`.
- **Response Format:** Flat JSON array `List[PredictionOut]`.
- **Exact Fields in `PredictionOut`:**
  - `id`, `prediction_code`, `assessment_id`, `assessment_code`, `patient_reference_id`, `model_name`, `predicted_class`, `predicted_probability`, `classification_threshold`, `model_version`, `created_at`
- **Critical Limitation Documented:**
  - `PredictionOut` does **not** return historical input snapshot values (`inputs`), `baseline_intercept`, `logit`, or `feature_contributions`.
  - Therefore, historical prediction inspection must display all stored `PredictionOut` fields cleanly and explicitly state when full input biomarkers / log-odds contribution breakdowns are not archived in the backend history payload—never silently re-running `/predict` to replace historical outputs.

---

## 2. Backend Filter & Pagination Capabilities vs. Client-Side Gaps

| Feature | Assessments (`/api/assessments`) | History (`/api/history`) | Audit Decision |
| :--- | :--- | :--- | :--- |
| Server Pagination | Supported (`page`, `limit`), no `total_pages` returned | Not supported (returns full array) | Assessments: use backend `page` + `limit` (`hasNextPage` inferred from `rows.length === limit`, plus `/api/dashboard/summary` total count when available). History: client-side pagination over full returned list. |
| Patient Ref Search | Supported (`patient_reference` / `search`) | Client-side only | Assessments: debounce (`300ms`) + server query (`patient_reference`) + `AbortController` / sequence guard. History: client-side search across `patientReferenceId`, `predictionCode`, `assessmentCode`. |
| Date Filter | Not supported on server | Not supported on server | Assessments: optional client-side date filter applies strictly to fetched page/local rows (labeled clearly if active). History: full client-side date range filter (`ALL`, `7D`, `30D`, custom YYYY-MM-DD / date match) over full dataset. |
| Model Filter | Backend field `selected_model` exists (nullable) | `model_name` exists; current production inference uses Logistic Regression | Assessments: show actual `selected_model` & filter by `Logistic Regression` / `Not Evaluated` / `Historical ANN` only if present in loaded records. History: reflect actual stored `model_name` values rather than misleading non-existent selectors when all records are `Logistic Regression`. |
| Outcome / Classification | Backend `predicted_class` (`0`, `1`, `null`) | `predicted_class` (`0`, `1`) & `predicted_probability` | Client-side classification & UI probability grouping filter (`<35%`, `35–49%`, `>=50%`) clearly distinguishing readability bands vs `0.50` model cutoff. |
| Sorting | Fixed server `created_at DESC`; local sort on loaded page | Client-side sort over full dataset | Assessments: newest/oldest/probability sort on current page (explicitly labeled) + newest-first default. History: `Newest First`, `Oldest First`, `Probability High→Low`, `Probability Low→High`. |

---

## 3. Audit of Existing Frontend Gaps & Safety Issues

1. **Silent Cached / Offline Fallback ([assessmentStore.js](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/services/assessmentStore.js)):**
   - Currently swallows HTTP `401`/`403`/`404`/`422`/`500` errors and returns `localStorage` fallback silently—even when the backend authentically returns `[]` (0 records)! A newly registered doctor with 0 DB rows could confuse stale localStorage data with live PostgreSQL data, or miss session/auth errors.
   - `assessmentStore.js` hardcodes `doctorName: 'Attending Physician'` during backend mapping instead of leaving unavailable clinician display metadata honest or reading `doctorUser?.name` only where verified.
   - **Remediation:** Add structured query functions returning `{ records, source: 'live' | 'cached_fallback', httpStatus, error, hasMore }` (while keeping existing function signatures backward-compatible), explicitly distinguishing empty `[]` live responses (`source: 'live'`) from offline/error fallbacks (`source: 'cached_fallback'`), and never logging patient values to `console`.
2. **Broken Cross-Navigation ([App.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/App.jsx#L418-L425)):**
   - `PredictionHistoryPage`'s `onSelectAssessment` previously ignored its argument (`onSelectAssessment={() => { setActivePage('assessments') }}`). Passing an assessment filter/selection state from `App.jsx` allows clicking an Assessment ID in History to jump directly to matching records in Patient Assessments, and clicking `"View History"` in Assessments opens Prediction History filtered to that patient/assessment reference.
3. **CRUD & Authorization Honesty (`PatientAssessmentsPage.jsx` & `PredictionHistoryPage.jsx`):**
   - Existing app already supports Create, Edit, and Delete in `PatientAssessmentsPage.jsx` (and Delete in `PredictionHistoryPage.jsx`), and backend `/api/assessments` supports `POST`/`PUT`/`DELETE`. Existing modal actions should clearly connect/sync safely without inventing non-existent Export/Share buttons, while `"Open in Risk Assessment"` preserves `onSelectForPrediction`.
   - `PatientAssessmentsPage.jsx` currently lists `v2` / `doctorName` from localStorage defaults; when reading backend rows without `version`, do not fabricate version tags (`v1`), and show `—` for missing optional metadata.
   - Note that `PredictionOut` / backend `/api/history` does NOT expose a `DELETE /api/history/{id}` endpoint; remove misleading fake-sync assumptions on History deletion or clearly clarify local-only removal vs immutable server audit log (and actually, `GET /api/history` has no backend delete endpoint, so offering a "Delete" button on server history rows would either silently reappear on refresh or mislead users! Wait: check carefully whether removing or scoping local delete is safer — document/handle cleanly: only allow deleting local-only fallback entries if applicable, OR inspect `confirm` copy so we never imply backend deletion when no `DELETE /api/history` endpoint exists!).
4. **Shared Neural Pulse Primitives Underutilized:**
   - Existing `DataTableToolbar`, `DataTableShell`, `ClinicalSelect`, `ErrorState`, `SkeletonBlock`, `LoadingState`, `StatusBadge`, `ConfirmDialog` should be reused cleanly rather than custom inline markup.
5. **CSS Bundle Size Note (Stage 15 Legacy Ceiling):**
   - `neural-pulse.css` + app styles currently produce `122,964 B` (`index-*.css`) vs Stage 15's legacy `120,000 B` ceiling. Stage 8 styles must reuse existing `.np-table-*`, `.np-controls-bar`, `.np-pagination`, `.np-modal-*`, `.np-badge-*`, and `.np-card-*` tokens cleanly while keeping added CSS lean and responsive.

---

## 4. Audit Decision

All Stage 8 UI, filter, detail inspection, pagination, error handling, and cross-navigation requirements can be implemented **cleanly in the frontend without any backend changes**. Proceeding directly to Stage 8 frontend implementation.
