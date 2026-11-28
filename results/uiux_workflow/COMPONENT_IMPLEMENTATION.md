# STAGE 4 — Modular Shared TypeScript UI Architecture

**Project:** CardioPredict — Neural Pulse Clinical Intelligence Platform  
**TypeScript Config:** [tsconfig.json](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/tsconfig.json) (`strict: true`, React 18 `@types/react@^18.3.18`)  
**ESLint Config:** [eslint.config.js](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/eslint.config.js) (`eslint@10` + `typescript-eslint@8` + `eslint-plugin-react-hooks`)

---

## 1. Type Contracts & Modular Structure

- Shared clinical interfaces extracted into [clinical.ts](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/types/clinical.ts):
  - `RiskTier`, `ReferenceState`, `ReferenceRangeStatus`, `DoctorUser`, `FeatureContribution`, `AssessmentRecord`, `NavItemConfig`
- All shared UI primitives modularized as strict TypeScript `.tsx` files under `frontend/src/components/ui/` with canonical re-exports from [index.ts](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/index.ts) and [index.js](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/index.js).

---

## 2. Implemented Stage 4 Component Library

| Component | Exported Symbols | File | Key Craft & Accessibility Enhancements |
| :--- | :--- | :--- | :--- |
| **Application Shell** | `AppShell` | [AppShell.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/AppShell.tsx) | Keyboard skip link (`#np-main-content`), obsidian/frost ambient grid, scrim drawer, documented main landmark & footer |
| **Sidebar** | `Sidebar` | [Sidebar.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/Sidebar.tsx) | `272px -> 80px` desktop collapse, `aria-current="page"`, spring `layoutId` pill highlight, route hover prefetch, `Biomarker Guide` (`11` badge) |
| **TopNavigation** | `TopNavigation` | [TopNavigation.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/TopNavigation.tsx) | Mobile menu trigger (`>=44px`), `⌘K` Quick Search button, `New Prediction` CTA, `ThemeToggle`, Physician account menu |
| **PageHeader** | `PageHeader` | [PageHeader.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/PageHeader.tsx) | Semantic status badge, clean heading hierarchy, responsive wrapping actions |
| **GlassCard** | `GlassCard`, `GlassPanel` | [GlassCard.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/GlassCard.tsx) | Supports Apple HIG 2-layer discipline (`glass` / `elevated` vs crisp `content` / `subtle`), DOM-ref pointer spotlight with zero React state churn |
| **Action Buttons** | `PrimaryButton`, `PrimaryActionButton`, `SecondaryButton`, `DangerButton`, `IconButton` | [Buttons.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/Buttons.tsx) | Immediate pointer-down `scale(0.97)` feedback, `aria-busy` async spinner, `>=44px` coarse/mobile hit areas |
| **MetricCard** | `MetricCard`, `PrecisionMetric` | [MetricCard.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/MetricCard.tsx) | Tabular numerals (`tnum`), skeleton placeholder when loading, restrained top accent bar |
| **ClinicalInput** | `ClinicalInput`, `BiomarkerInput` | [ClinicalInput.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/ClinicalInput.tsx) | Explicit `htmlFor` labeling, units, `ClinicalTooltip`, 2px dynamic reference bar, inline `role="alert"` error message |
| **SegmentedToggle** | `SegmentedClinicalToggle`, `SegmentedToggle` | [SegmentedClinicalToggle.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/SegmentedClinicalToggle.tsx) | Full `role="radiogroup"` + `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation + spring `layoutId` sliding highlight |
| **Probability Ring** | `RiskIndicator`, `ProbabilityRing` | [RiskIndicator.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/RiskIndicator.tsx) | SVG circular gradient gauge, integrated `0.50` decision threshold tick marker, Motion count-up bypassing under `prefers-reduced-motion` |
| **Impact Chart** | `ContributionChart`, `FeatureImpactChart` | [ContributionChart.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/ContributionChart.tsx) | Diverging horizontal log-odds bars with animated reveal, explicit signed `+/-` readouts, keyboard-accessible click-to-inspect rows |
| **Explanation Card** | `FeatureExplanationCard` | [FeatureExplanationCard.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/FeatureExplanationCard.tsx) | Scroll target `#exp-card-<feature>`, `Logit Impact:` badge, genuine `Dataset cohort average` readout, `Stethoscope` callout |
| **Logit Math Drawer** | `LogitMathAccordion` | [LogitMathAccordion.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/LogitMathAccordion.tsx) | Collapsed-by-default mathematical proof of intercept + 11 contributions -> exact sigmoid probability |
| **Command Palette** | `CommandPalette` | [CommandPalette.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/CommandPalette.tsx) | `⌘K`/`Ctrl+K` quick launcher scoped strictly to signed-in doctor records, Tab focus trap, Esc focus restore |
| **Feedback & Modals** | `LoadingState`, `SkeletonBlock`, `EmptyState`, `ErrorState`, `NotificationToast`, `ModalDialog`, `ModalCloseButton` | [States.tsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/States.tsx) | ECG pulse status indicator, retryable alert banner, focus-trapped Esc-dismissible modal primitives |
