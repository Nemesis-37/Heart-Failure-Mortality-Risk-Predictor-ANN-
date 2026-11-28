# PHASE 16 — COMPONENT & FILE INVENTORY

## 1. New Components & Utilities Created

| File Path | Exported Symbols | Role in Architecture |
| --- | --- | --- |
| [biomarkerMetadata.js](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/utils/biomarkerMetadata.js) | `BIOMARKER_CONFIG`, `evaluateReferenceRange`, `countValidatedBiomarkers` | Reviewed clinical reference bounds, neutral demographic guards, and strict validation completion counter across all 11 model features |
| [generatePredictionReportPdf.js](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/utils/generatePredictionReportPdf.js) | `generatePredictionReportPdf`, `buildClinicalNoteText` | Zero-dependency ISO 32000-1 / PDF 1.4 individual assessment report exporter + formatted clinical clipboard note generator |
| [ReferenceRangeIndicator.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/ReferenceRangeIndicator.jsx) | `ReferenceRangeIndicator` | Renders animated `2px` bottom border indicator (`#10B981`, `#F59E0B`, `#FF2E54`, or neutral) plus informational caption |
| [SegmentedClinicalToggle.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/SegmentedClinicalToggle.jsx) | `SegmentedClinicalToggle` | Tactile accessible binary radio toggle distinguishing clinical comorbidity flags (`No (0)` / `Yes (1)`) from neutral demographic sex toggles |
| [AssessmentStickyFooter.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/AssessmentStickyFooter.jsx) | `AssessmentStickyFooter` | Sticky frosted bottom preview bar showing validated completion count (`X / 11 Biomarkers Completed`), progress bar, reset, and submit CTA |
| [FeatureExplanationCard.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/FeatureExplanationCard.jsx) | `FeatureExplanationCard` | Scannable factor card with `Logit Impact` badge, genuine `Dataset cohort average` readout when present, `Stethoscope` `3px` review callout, and scroll highlight target |
| [LogitMathAccordion.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/LogitMathAccordion.jsx) | `LogitMathAccordion` | Default-collapsed `Inspect Logit Math` drawer showing intercept, raw feature contributions sum, reconstructed logit, pipeline logit, and sigmoid probability |
| [CommandPalette.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/CommandPalette.jsx) | `CommandPalette` | Lazy-loaded `⌘K` / `Ctrl+K` quick launcher supporting navigation, biomarker lookup, and strictly doctor-scoped patient record search |

---

## 2. Modified Application Files

| File Path | Summary of Phase 16 Changes |
| --- | --- |
| [neural-pulse.css](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/styles/neural-pulse.css) | Updated glass & primary CTA tokens, `272px` sidebar non-truncating label rules, Command Palette styles, hero ECG sweep keyframes, chart gridlines & tooltip CSS, `2px` ref bars, clinical toggles, sticky footer, compact results toolbar, gauge halos, card pulse keyframes, cohort comparison & callout styles |
| [Buttons.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/Buttons.jsx) | Exported `PrimaryActionButton` alias alongside upgraded `#00E5FF -> #0072FF` primary styling |
| [GlassCard.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/GlassCard.jsx) | Exported `GlassPanel` alias |
| [MetricCard.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/MetricCard.jsx) | Exported `PrecisionMetric` alias |
| [ClinicalInput.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/ClinicalInput.jsx) | Integrated `ReferenceRangeIndicator` slot (`referenceStatus` prop) and exported `BiomarkerInput` alias |
| [RiskIndicator.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/RiskIndicator.jsx) | Upgraded SVG ring with tier `<linearGradient>`, outer halo glow, classification label, and exported `ProbabilityRing` alias |
| [ContributionChart.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/ContributionChart.jsx) | Added scale tick gridlines, clickable keyboard-accessible rows, hover tooltip details, gradient diverging bars, and exported `FeatureImpactChart` |
| [index.js](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/index.js) | Barrel exports for all 20 UI primitives & Phase 16 aliases |
| [AppLayout.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/layouts/AppLayout.jsx) | Renamed nav item to `Biomarker Guide` (`11`), integrated global `Cmd+K`/`Ctrl+K` shortcut, `⌘K Quick Search` button, lazy `CommandPalette`, and `PrimaryActionButton` |
| [App.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/App.jsx) | Added `onNavigateToAssessments` callback to `PredictionResultsPage` breadcrumb navigation |
| [DashboardHome.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/DashboardHome.jsx) | Added animated decorative ECG light-beam sweep, Y-axis + gridlines + hover tooltip on Activity chart, and aligned card #6 label to `Biomarker Guide` |
| [ClinicalGuidePage.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/ClinicalGuidePage.jsx) | Updated page header title to `Biomarker Guide` matching sidebar navigation |
| [DoctorDashboard.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/DoctorDashboard.jsx) | Integrated `BiomarkerInput` reference indicators, `SegmentedClinicalToggle` pills across all 5 binary inputs, and `AssessmentStickyFooter` live completion counter |
| [PredictionResultsPage.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/pages/PredictionResultsPage.jsx) | Upgraded compact metadata breadcrumb toolbar, PDF export, copy clinical note, `ProbabilityRing`, interactive `FeatureImpactChart`, `LogitMathAccordion`, and `FeatureExplanationCard` highlights |
| [test_phase15_frontend.py](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/scripts/test_phase15_frontend.py), [test_phase16_refinement.py](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/scripts/test_phase16_refinement.py) | Updated Phase 15 label expectation (`Biomarker Guide`, `Inspect Logit Math`) and created dedicated Phase 16 unit + Vite SSR + CSS audit test script |

---

## 3. Unmodified Protected Core Modules
- `main.py`, `clinical/`, `auth/`, `backend/`, `models/logistic_regression_pipeline.joblib`, `models/lr_explainer.py`, PostgreSQL/SQLite schemas, prediction math (`0.50` threshold, 11 baseline features without `time`).
