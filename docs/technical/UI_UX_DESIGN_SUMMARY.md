# UI/UX Design Summary — Neural Pulse Clinical Console

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Design System:** Neural Pulse (Obsidian Dark & Clinical Frost Light Themes)  
**Frontend Stack:** React 18, Vite 6, Tailwind CSS v4, Lucide Icons, Motion

---

## 1. Design Identity & Theme Architecture

- **Obsidian Dark (`#04070D` canvas)** & **Clinical Frost Light** themes implemented via CSS custom properties in `frontend/src/index.css` and `ThemeContext.jsx`, toggled via `ThemeToggle.jsx`.
- **Typography & Surface Hierarchy:** High-contrast opaque clinical surfaces (`np-surface`, `GlassCard`), cyan/blue clinical accents, tabular numeric readouts for biomarkers and probabilities, and `prefers-reduced-motion` support.

---

## 2. Consolidated Page Architecture

| Page / Module | Purpose |
|---|---|
| `UnifiedLogin.jsx` / `DoctorRegister.jsx` / `DoctorOtpVerification.jsx` | Role-aware authentication, physician registration with medical council credential upload, and 6-digit OTP verification |
| `AppLayout.jsx` & `CommandPalette.jsx` | Shared responsive navigation shell, doctor avatar/profile modal, and keyboard command palette |
| `DoctorDashboard.jsx` | 11-feature clinical assessment input form (`BiomarkerInput`, `SegmentedClinicalToggle`), biomarker reference hints, reset confirmation, duplicate-submit guard |
| `PredictionResultsPage.jsx` | Logistic Regression probability ring, `0.50` threshold indicator, exact log-odds contribution chart (`FeatureImpactChart`), `LogitMathAccordion`, and PDF/print export |
| `PatientAssessmentsPage.jsx` | Physician-scoped assessment records table (`DataTableShell`), patient reference search, filters, pagination, and detail modal |
| `PredictionHistoryPage.jsx` | Historical `PRD-*` prediction log with model badges, probability bands, and detail inspection |
| `ModelPerformancePage.jsx` | Comparative 5-fold stratified CV metrics for Logistic Regression vs. ANN |
| `ClinicalGuidePage.jsx` & `HeartHealthCounsellingPage.jsx` | Clinical feature reference guide and patient counselling PDF generator with category/point exclusion filtering |
| `AdminDashboard.jsx` | Hospital administrator portal for doctor directory, credential document review, approval/rejection, activity analytics, and model metrics |

---

## 3. Verified Quality Checks

- `npm run lint` (`eslint src`): **0 errors, 0 warnings**
- `npx tsc --noEmit`: **0 errors**
- `npm run build` (`vite build`): **2,653 modules built cleanly**
- Node.js unit suites (`tests/frontend/test_counselling_enhancements.js`, `test_pdf_exclusion_filtering.js`, `test_pdf_generation_complete.js`): **all passed**
- Manual browser QA checklist for viewports (`1440px`–`360px`) and WCAG AA accessibility: `docs/presentation/STAGE_10_MANUAL_BROWSER_QA.md`
