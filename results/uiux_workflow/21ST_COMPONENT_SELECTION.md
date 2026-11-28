# STAGE 3 — Component Research, Selection & Implementation Blueprint

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Stage:** 3 — Inspection, Component Audit & Implementation Blueprint (Research & Planning Only — Zero UI/Backend Code Changed)  
**Prerequisite Specs:** [STAGE_1_DESIGN_TOOLS_AUDIT.md](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/results/uiux_workflow/STAGE_1_DESIGN_TOOLS_AUDIT.md), [NEURAL_PULSE_DESIGN_SYSTEM.md](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/results/uiux_workflow/NEURAL_PULSE_DESIGN_SYSTEM.md)  
**Offline Registry Notice:** As verified in Stage 1, `@21st-dev/cli` is not installed locally (`ENOTCACHED` offline). Pattern selections below apply the installed `21st-dev/skill` methodology (`21st-ui-build`, `21st-ui-review`, `21st-ui-explore`) grounded directly in verified CardioPredict primitives; no remote registry downloads were executed or claimed.

---

## 1. Complete Application Route & API Inventory

### 1.1 Frontend Views (`frontend/src/App.jsx` State-Based SPA Router)
| Context / Gate | Route Key | Screen Component | Navigation / Trigger | Lazy Split |
| :--- | :--- | :--- | :--- | :--- |
| **Unauthenticated (`!doctorUser`)** | `authMode = 'login'` | `UnifiedLogin.jsx` | Default entry + Forgot Password inline stages | Eager initial shell |
| **Unauthenticated** | `authMode = 'register'` | `DoctorRegister.jsx` | "Create Physician Account" link in login | `React.lazy` + hover prefetch |
| **Unauthenticated** | `authMode = 'otp'` | `DoctorOtpVerification.jsx` | Automatic after `onRegisterSuccess` | `React.lazy` + hover prefetch |
| **Admin (`!doctorUser`, token)** | `authMode = 'admin'` | `AdminDashboard.jsx` *(also `AdminDoctorVerification.jsx` alias)* | Admin login via `UnifiedLogin`; sub-tabs `overview`, `management`, `verification`, `activity`, `performance` | `React.lazy` + hover prefetch |
| **Physician (`doctorUser`)** | `activePage = 'dashboard'` | `DashboardHome.jsx` | Default physician landing inside `AppLayout` | Eager authenticated home |
| **Physician** | `activePage = 'prediction'` | `DoctorDashboard.jsx` (`embedded={true}`) | Sidebar, TopNavigation CTA, or Edit Assessment | `React.lazy` + hover prefetch |
| **Physician** | `activePage = 'prediction-results'` | `PredictionResultsPage.jsx` | Automatic on `/predict` success | `React.lazy` + hover prefetch |
| **Physician** | `activePage = 'assessments'` | `PatientAssessmentsPage.jsx` | Sidebar navigation item & Dashboard shortcut | `React.lazy` + hover prefetch |
| **Physician** | `activePage = 'history'` | `PredictionHistoryPage.jsx` | Sidebar navigation item & Workflow step 3 | `React.lazy` + hover prefetch |
| **Physician** | `activePage = 'parameters'` | `ClinicalGuidePage.jsx` | Sidebar navigation item ("Biomarker Guide • 11") | `React.lazy` + hover prefetch |
| **Physician** | `activePage = 'counselling'` | `HeartHealthCounsellingPage.jsx` | Sidebar navigation item | `React.lazy` + hover prefetch |
| **Standalone (Unrouted)** | *Unwired* | `pages/ModelPerformancePage.jsx` | Present on disk (`1,159` lines); currently unimported by `App.jsx` / `AdminDashboard.jsx` | Standalone module |
| **Standalone (Unrouted)** | *Unwired* | `pages/PlaceholderPage.jsx` | Present on disk (`48` lines); milestone fallback view | Standalone module |

### 1.2 Preserved Vite Proxy & FastAPI Routes
- **Core / ML (`main.py`)**: `/`, `/health`, `/api/health`, `/db-health`, `/api/db-health`, `/health/db`, `/predict`, `/api/predict`, `/predict-ann`, `/api/predict-ann`, SPA fallback `/{full_path:path}`.
- **Auth (`auth/router.py`, `/auth` & `/api/auth`)**: `/register`, `/send-otp`, `/resend-otp`, `/verify-otp`, `/register-json`, `/login`, `/refresh`, `/logout`, `/me`, `/profile-photo`, `/profile-photo/{doctor_id}`.
- **Admin (`admin/router.py`, `/admin` & `/api/admin`)**: `/login`, `/me`, `/forgot-password`, `/verify-reset-otp`, `/reset-password`, `/overview`, `/dashboard/summary`, `/dashboard/recent-activity`, `/doctor-activity`, `/doctors/{doctor_id}/activity`, `/model-performance`, `/doctors`, `/doctors/pending`, `/doctors/{doctor_id}`, `/doctors/{doctor_id}/document`, `/doctors/{doctor_id}/approve`, `/doctors/{doctor_id}/reject`, `/doctors/{doctor_id}/toggle-active`.
- **Clinical (`clinical/router.py`, `/` & `/api`)**: `/assessments`, `/assessments/{assessment_id}`, `/assessments/{assessment_id}/predictions`, `/dashboard/summary`, `/dashboard/recent-assessments`, `/dashboard/recent-predictions`, `/dashboard/prediction-distribution`, `/dashboard/model-usage`, `/history`, `/dashboard/stats`.

---

## 2. Existing Component Inventory

### 2.1 `frontend/src/components/ui/` (26 Files: 23 `.tsx` Primitives + Barrels)
- **Layout & Navigation**: `AmbientBackground.tsx` (`22`L), `AppShell.tsx` (`151`L), `Sidebar.tsx` (`181`L), `TopNavigation.tsx` (`193`L), `PageHeader.tsx` (`51`L), `PageTransition.tsx` (`29`L), `CommandPalette.tsx` (`319`L + `CommandPalette.jsx` re-export).
- **Surfaces & Actions**: `GlassCard.tsx` (`68`L, exports `GlassPanel`), `Buttons.tsx` (`115`L: `PrimaryButton`, `PrimaryActionButton`, `SecondaryButton`, `DangerButton`, `IconButton`), `StatusBadge.tsx` (`37`L), `MetricCard.tsx` (`63`L, exports `PrecisionMetric`), `WorkflowCard.tsx` (`85`L), `States.tsx` (`141`L: `LoadingState`, `SkeletonBlock`, `EmptyState`, `ErrorState`, `NotificationToast`), `ConfirmDialog.tsx` (`130`L: `ModalDialog`, `ModalCloseButton`).
- **Clinical Form & Prediction Explainability**: `ClinicalInput.tsx` (`73`L, exports `BiomarkerInput`), `ClinicalTooltip.tsx` (`50`L), `ReferenceRangeIndicator.tsx` (`33`L), `SegmentedClinicalToggle.tsx` (`100`L, exports `SegmentedToggle`), `AssessmentStickyFooter.tsx` (`73`L), `RiskIndicator.tsx` (`136`L, exports `ProbabilityRing`), `ContributionChart.tsx` (`155`L, exports `FeatureImpactChart`), `FeatureExplanationCard.tsx` (`117`L), `LogitMathAccordion.tsx` (`153`L).
- **Barrels & Types**: `index.ts` (`29`L), `index.js`, `src/types/clinical.ts` (`57`L).

### 2.2 Domain Widgets (`frontend/src/components/`) & Shell (`layouts/`)
- `layouts/AppLayout.jsx` (`197`L) — composes `AppShell` + keyboard shortcuts (`Cmd/Ctrl+K`, `Escape`) + photo/palette lazy overlays.
- `DoctorAvatar.jsx` (`88`L), `DoctorProfilePhotoModal.jsx` (`308`L), `MedicalAiVisualizer.jsx` (`157`L), `OtpWaitingVisualizer.jsx` (`83`L), `PatientSupportCard.jsx` (`102`L), `ThemeToggle.jsx` (`29`L).

---

## 3. Component Audit & Classification (`REUSE` / `ENHANCE` / `REPLACE` / `CREATE`)

| Component | Classification | Audit Basis (Visual, A11y, Motion, Responsive, Deps, Neural Pulse) | Planned Stage 4+ Action |
| :--- | :--- | :--- | :--- |
| `AmbientBackground.tsx` | **REUSE** | Pure CSS coordinate dot grid + `transform`/`opacity` aurora orbs; pauses under `prefers-reduced-motion`; `aria-hidden="true"`. | Keep unchanged. |
| `AppShell.tsx`, `Sidebar.tsx`, `TopNavigation.tsx`, `AppLayout.jsx` | **REUSE** | Clean Layer-1 frosted glass shell; includes `.np-skip-link`, ARIA nav landmarks, drawer Escape/click-outside handling, `prefetchRoute`, and `Cmd/Ctrl+K`. | Minor CSS focus-ring & z-index token alignment only. |
| `PageHeader.tsx`, `PageTransition.tsx` | **REUSE** | Consistent header slot + critically damped `240ms` `[0.22, 1, 0.36, 1]` transition under `<MotionConfig reducedMotion="user">`. | Remove Layer-2 blur from `.np-page-header` CSS in Stage 4/6. |
| `CommandPalette.tsx` (+ `.jsx`) | **REUSE** | Lazy chunk, `ArrowUp/Down/Enter/Escape`, scoped strictly to signed-in doctor's patient IDs + 6 workspaces + 11 biomarkers. | Audit scrollbar focus reveal on compact viewports. |
| `MetricCard.tsx`, `StatusBadge.tsx` | **REUSE** | Uses `.np-tabular`, `SkeletonBlock` inline loader, muted periods, semantic clinical badges. | Remove Layer-2 blur from `.np-metric-card` CSS. |
| `SegmentedClinicalToggle.tsx` | **REUSE** | Accessible `role="radiogroup"` + `ArrowLeft/Right/Home/End` keyboard nav + `motion.span layoutId` spring (`stiffness: 420, damping: 32`). | Verify light/dark active focus ring contrast. |
| `ClinicalTooltip.tsx`, `ReferenceRangeIndicator.tsx` | **REUSE** | Focus/hover/click `aria-describedby` tooltip + informational non-blocking 2px bar with `aria-live="polite"`. | Bound tooltip popup max-width on `375px` viewports. |
| `RiskIndicator.tsx`, `ContributionChart.tsx`, `FeatureExplanationCard.tsx`, `LogitMathAccordion.tsx` | **REUSE** | Uses real backend probability/log-odds outputs (`0.50` tick mark, SSR-safe `prefersReduced`, keyboard-focusable bar rows, exact math identity). | Ensure chart text/tick colors meet dark/light contrast `>= 4.5:1`. |
| `DoctorAvatar.jsx`, `DoctorProfilePhotoModal.jsx`, `PatientSupportCard.jsx`, `ThemeToggle.jsx` | **REUSE** | Use `ModalDialog`, `GlassCard`, `StatusBadge`, and `lucide-react` cleanly with fallbacks and disclaimer. | Minor light/dark styling token polish on `DoctorProfilePhotoModal`. |
| `GlassCard.tsx` | **ENHANCE** | Currently defaults `variant = 'glass'` (`L23`), applying heavy backdrop blur to Layer-2 content cards (`liquid-glass.md` violation). | Switch default `variant` to `'content'`, reserving `'glass'` / `'elevated'` explicitly for Layer-1 floating UI. |
| `Buttons.tsx` | **ENHANCE** | Strong structure & spinner states, but `.np-btn-danger` (`neural-pulse.css:495`) pairs `#FFFFFF` on `#FF2E54` (`3.64:1` AA fail). | Update danger fill to `#BE123C` (`6.29:1` with white) and verify `44px` coarse/mobile hit height on all button variants. |
| `ClinicalInput.tsx` | **ENHANCE** | Strong label/`htmlFor`/error/`Ref info` composition; `.np-input` (`neural-pulse.css:2108`) uses `42px` height and `0.9rem` (`14.4px`) mobile text. | Enforce `min-height: 44px` and `font-size: 16px` under `@media (max-width: 768px), (pointer: coarse)`. |
| `AssessmentStickyFooter.tsx` | **ENHANCE** | Keeps progress count (`X / 11`), Reset, and non-disabled Submit CTA reachable without hiding form errors. | Add `scroll-padding-bottom` clearance so focused fields never sit beneath the sticky bar. |
| `ConfirmDialog.tsx` | **ENHANCE** | Has `Tab` trap, `Escape` close, and focus restoration; `AdminDashboard.css` still conflicts on `z-index: 999`. | Standardize `--z-modal: 90` and expose an explicit `ConfirmDialog` preset wrapper alongside `ModalDialog` if helpful for History/Assessments delete confirmations. |
| `States.tsx` | **ENHANCE** | Complete loading SVG, skeletons, empty, error, toast primitives. | Enforce `>= 44px` close hit target on `NotificationToast` on mobile and add `role="status"` toast contrast check. |
| `MedicalAiVisualizer.jsx`, `OtpWaitingVisualizer.jsx` | **ENHANCE** | Already support hover/focus pause + reduced motion + CSS var colors, but rely on hardcoded styles in `AuthPages.css`. | Align internal surface classes with unified CSS variables when migrating `AuthPages.css`. |
| `WorkflowCard.tsx` | **REPLACE** *(interactive element semantics)* | Renders clickable `<motion.div role="button" tabIndex={0}>` (`L43–L62`), violating semantic button rules and lacking native `Space` scroll prevention guarantees on all browsers. | Replace outer wrapper with `<motion.button type="button">` when `onClick` is supplied, keeping existing classes & spotlight ref behavior intact. |
| `AdminDashboard.jsx` inline shortcut cards & custom pills/buttons | **REPLACE** *(inline DOM pattern)* | 4 quick-action `<div role="button">` cards (`L599–674`), 21 hand-coded SVG icons, rose pill `#fff` on `#FF5C77` (`3.05:1`), `"10-fold CV"` factual error (`L685`, `L1652`). | Replace with semantic `<button>` / `WorkflowCard`, `lucide-react` icons, `StatusBadge`, `PageHeader`, `MetricCard`, and `5-Fold` factual copy. |
| *Missing Shared Shell / Primitives (minimal set)* | **CREATE** | `UnifiedLogin`, `DoctorRegister`, `DoctorOtpVerification` duplicate split auth chrome + SVGs (`AuthPages.css`), and `Assessments`/`History`/`Admin` share filter+table toolbar styling. | Create **at most 2** lightweight wrappers only if warranted during Stage 4/6: `AuthSplitShell.tsx` (unifies all 3 auth pages under dark Neural Pulse tokens) and `DataTableToolbar.tsx` (unifies search + pill filters across Assessments/History/Admin). Avoid duplicating existing `GlassCard` or table CSS. |

---

## 4. 21st.dev Pattern Research (Offline Skill-Grounded)

*(Grounded strictly in `21st-ui-build` / `21st-ui-review` principles + Stage 2 specifications; zero remote `@21st-dev/cli` downloads executed.)*

| # | Pattern & Location | Why It Improves Existing UI | Existing Coverage | A11y Considerations | Complexity & Extra Deps |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Clinical Console Dashboard** (`DashboardHome`) | Tightens hero/metric card surface contrast (Layer-2 opaque), eliminates nested blur jitter, elevates telemetry scannability. | `MetricCard`, `WorkflowCard`, `GlassCard` | Non-color icons + text; KPI `.np-tabular`; `SkeletonBlock` loading states (`CLS < 0.1`). | **Low** — `0` new deps (`motion/react` + `lucide-react`). |
| 2 | **Collapsible Frosted Sidebar Rail** (`AppLayout` / `Sidebar`) | Preserves full chart horizontal canvas on laptops (`80px` collapsed / `272px` expanded) and clean slide drawer on mobile. | `Sidebar.tsx`, `AppShell.tsx` | `.np-skip-link`, `aria-current="page"`, Escape closes mobile drawer. | **Low** — `0` new deps. |
| 3 | **Metric KPI Cards** (`DashboardHome`, `AdminDashboard`) | Standardizes admin bespoke metric divs onto `MetricCard` with unified tabular alignment & top hairline edge. | `MetricCard.tsx` | Meaningful label hierarchy (`label -> value -> subtext`); no animated numeric delay obscuring reads. | **Low** — `0` new deps. |
| 4 | **Session Timeline & Band Visualization** (`DashboardHome`, `ModelPerformancePage`) | Replaces hardcoded light hex SVGs in `ModelPerformancePage` with token-aware dark/light bars and focusable tooltips. | Custom bar/dist DOM (`DashboardHome`) | Keyboard focus reveals same tooltip as mouse hover; visible table/text fallback. | **Medium** — `0` new deps (pure CSS + SVG). |
| 5 | **Command Palette (`Cmd+K`)** (`AppLayout`) | Instant keyboard navigation across 6 portals, 11 biomarkers, and current physician's assessments. | `CommandPalette.tsx` | Focus auto-targets search input, arrow keys scroll items into view, Escape restores focus. | **REUSE** (`0` new deps, already lazy-split). |
| 6 | **3-Stage Clinical Input Form + Sticky Footer** (`DoctorDashboard`) | Groups 11 biomarkers (`Demographics -> Labs -> Comorbidities`), prevents iOS zoom (`16px`), and anchors progress + CTA. | `ClinicalInput`, `ReferenceRangeIndicator`, `AssessmentStickyFooter` | Explicit `<label htmlFor>`, non-blocking `Ref info` cues, validate on click without pre-disabling submit. | **Low** — `0` new deps. |
| 7 | **Spring Segmented Control** (`SegmentedClinicalToggle`, Admin filter tabs) | Unifies Admin filter pills & binary comorbidity toggles onto accessible pill indicators. | `SegmentedClinicalToggle.tsx` | `role="radiogroup"` + arrow/Home/End keys + visible focus outline. | **Low** — `0` new deps (`motion/react`). |
| 8 | **Clinical Data Table & Card Fallback** (`PatientAssessmentsPage`, `PredictionHistoryPage`, `AdminDashboard`) | Shared horizontal-scroll framing + compact action buttons (`44px` touch target on mobile). | `.np-table-wrap` / `.np-table` CSS | Sticky headers readable at `12px` `--text-muted` (`#8496AE`/`#52627A`); keyboard action buttons labeled with patient ID. | **Medium** — `0` new deps. |
| 9 | **Accessible Overlay & Confirmation Dialogs** (`Admin`, `Assessments`, `History`, `Profile`) | Consolidates all `delete` / `approve` / `reject` / `document` modals onto single Layer-1 blur panel (`--z-modal: 90`). | `ConfirmDialog.tsx` (`ModalDialog`) | Focus trap (`Tab`/`Shift+Tab`), `role="alertdialog"` for destructive actions, trigger focus restoration. | **Low** — `0` new deps. |
| 10 | **Diverging Log-Odds Chart** (`ContributionChart`) | Clean interactive exploration of positive/negative patient feature drivers. | `ContributionChart.tsx` | Every row is `<button type="button">` with full quantitative `aria-label` summary + legend. | **REUSE** (`0` new deps). |
| 11 | **Calm ECG Loading & Structured Empty/Error States** (`States.tsx`, Admin tables) | Replaces unstyled `"Loading..."` strings in Admin tabs with unified skeleton & empty components. | `States.tsx` | `role="status"` / `role="alert"`, `aria-live="polite"`, retry handler preserving state. | **Low** — `0` new deps. |
| 12 | **Prediction Probability Gauge & Explanation Cards** (`PredictionResultsPage`) | Displays probability against explicit `0.50` tick mark + causal explanation cards + expandable logit math. | `RiskIndicator`, `FeatureExplanationCard`, `LogitMathAccordion` | Plain-language tier summary alongside color ring; non-diagnostic prototype disclaimer prominently framed. | **REUSE** (`0` new deps). |

---

## 5. Page-by-Page Component Blueprint

| Page & Route Key | Existing Components | REUSE | ENHANCE | REPLACE / CREATE | Proposed Layout & Interactions | Responsive & A11y Requirements |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Doctor Dashboard** (`activePage='dashboard'`) | `DashboardHome.jsx` | `MetricCard`, `StatusBadge`, `EmptyState`, `SkeletonBlock`, `PrimaryButton`, `SecondaryButton` | `GlassCard` (Layer-2 `content` surface) | **REPLACE** `WorkflowCard` clickable `div` -> semantic `<button>` | Top hero CTA + 4 tabular KPI cards + 2-column Timeline/Risk-Band split + 6-card subgrid workflow + recent table. Hover/focus tooltip on timeline bars. | `375px`: `1`-col stack; `768px`: `2`-col KPIs; `>=1024px`: `4`-col metrics + `2`-col charts. Tabular figures; non-color icons. |
| **New Prediction** (`activePage='prediction'`) | `DoctorDashboard.jsx` | `SegmentedClinicalToggle`, `StatusBadge`, `LoadingState`, `ErrorState` | `ClinicalInput`, `AssessmentStickyFooter`, `Buttons` | None | Sample Profile quick-fill (`Low` / `High` / `Moderate`) + 3 numbered sections (Patient ID/Demographics, 6 Labs, 4 Comorbidities) + sticky progress bar & submit CTA. | `1` col `<600px`, `2` cols `<900px`, `3` cols labs desktop. `16px` mobile inputs (`>=44px` height), dynamic `Ref info` hint, submit always enabled for validation feedback. |
| **Prediction Results** (`activePage='prediction-results'`) | `PredictionResultsPage.jsx` | `ProbabilityRing`, `ContributionChart`, `FeatureExplanationCard`, `LogitMathAccordion`, `PatientSupportCard`, `StatusBadge` | `GlassCard` (`.pr-hero-card` / `.pr-section-card` Layer-2 crisp surfaces) | None | Single-row breadcrumb + Copy Note & PDF Export toolbar; Section A ProbabilityRing + `0.50` threshold metrics; Section B diverging chart + Logit Math + ranked explanation cards + inputs review + disclaimer. | `2`-col hero (`ring + summary`) stacks `<780px`; toolbar wraps cleanly; chart row click scrolls & highlights card (`tabIndex={-1}` focus target). |
| **Patient Assessments** (`activePage='assessments'`) | `PatientAssessmentsPage.jsx` | `PageHeader`, `StatusBadge`, `ModalDialog`, `ModalCloseButton`, `EmptyState`, `SkeletonBlock` | `GlassCard`, `ClinicalInput`, `Buttons` | Consider shared `DataTableToolbar` | Search + model/status filter pills + paginated patient profile table + View/Edit/Create/Delete modals + "Run Prediction" launch handing record into `DoctorDashboard`. | Horizontal `.np-table-wrap` scroll on compact screens; mobile `44px` icon/action buttons; focus trapped in edit/delete modals. |
| **Prediction History** (`activePage='history'`) | `PredictionHistoryPage.jsx` | `PageHeader`, `StatusBadge`, `ModalDialog`, `ModalCloseButton`, `PatientSupportCard`, `EmptyState`, `SkeletonBlock` | `GlassCard`, `Buttons` | Reuse `DataTableToolbar` if created | Search + filters + sort (`NEWEST`) + paginated run history + Detail inspection modal with expandable input values & `PatientSupportCard`. | Tabular probability/timestamp columns; `alertdialog` confirmation on delete; ESC restores row button focus. |
| **Biomarker Guide** (`activePage='parameters'`) | `ClinicalGuidePage.jsx` | `PageHeader`, `StatusBadge`, `EmptyState`, `PrimaryButton`, `SecondaryButton` | `GlassCard` (Layer-2 `content`) | None | Search + category filters across all 11 UCI/pipeline features with expandable Cohort Range vs Standard Normal clinical cards & direct jump to Assessment. | Collapsible accordions (`aria-expanded`); CSS grid `1->2->3` columns; strictly informational disclaimers. |
| **Counselling Resources** (`activePage='counselling'`) | `HeartHealthCounsellingPage.jsx` | `PageHeader`, `StatusBadge`, `PrimaryButton`, `SecondaryButton` | `GlassCard` (Layer-2 `content`) | None | 6 lifestyle domain tabs/sections with clinical takeaways, tips, and zero-dependency client PDF handbook export button. | Readable `60–75` ch measure on desktop; keyboard-accessible domain navigation; Lucide icons replace generic glyphs. |
| **Model Performance** (`ModelPerformancePage.jsx` & Admin `'performance'` tab) | `ModelPerformancePage.jsx`, `AdminDashboard.jsx` | Existing benchmark figures (`5-Fold Stratified CV` LR `77.17%` AUROC vs ANN `75.68%`) | Migrate inline SVG bars & metric cards onto Neural Pulse CSS vars | **ENHANCE / ALIGN** (`5-Fold` copy parity; integrate into Admin/App cleanly using `PageHeader` & `MetricCard`) | Toggle Table vs SVG Grouped Bar Chart + fold-by-fold breakdown highlighting why calibrated Logistic Regression remains production pipeline. | Replace hardcoded `#e2e8f0`/`#0f172a` SVG colors with `--text-*`/`--border-*` vars so dark & light modes render cleanly. |
| **Doctor Profile Modal** (`TopNavigation` / `Sidebar` trigger) | `DoctorProfilePhotoModal.jsx`, `DoctorAvatar.jsx` | `DoctorAvatar`, `ModalDialog`, `ModalCloseButton`, `PrimaryButton`, `SecondaryButton` | Contrast polish on dropzone & error alerts in light/dark themes | None | Shows physician name/role/initials/avatar + JPEG/PNG/WebP `<=5 MB` upload preview -> `/auth/profile-photo` + local fallback sync. | Focus trapped in `ModalDialog`, explicit file input `<label>`, clear `5 MB`/format validation alerts. |
| **Authentication & Registration** (`login`, `register`, `otp`) | `UnifiedLogin.jsx`, `DoctorRegister.jsx`, `DoctorOtpVerification.jsx` | `MedicalAiVisualizer`, `OtpWaitingVisualizer` | Migrate `AuthPages.css` (`90` hex literals -> Neural Pulse tokens), adopt `Buttons` & Lucide icons | **CREATE** optional `AuthSplitShell.tsx` to unify all 3 auth screens cleanly | Split-screen dark obsidian panel: clinical visualizer left + clean single-card form right (Login + inline Forgot Password OTP reset; Registration + file cert upload; 6-digit OTP verify + resend countdown). | Stack single-column `<992px` (`<1024px`); `16px` mobile inputs; allow password manager paste; preserve `aria-live` countdown & error banners. |
| **Admin Portal** (`authMode='admin'`) | `AdminDashboard.jsx`, `AdminDoctorVerification.jsx` | `ModalDialog`, `ModalCloseButton`, `ThemeToggle` | Replace `AdminDashboard.css` `--admin-*` vars & `z-index: 999` with unified tokens; use `MetricCard` + `StatusBadge` + `SkeletonBlock` | **REPLACE** `4` `<div role="button">` quick-action cards & fix `#fff` on `#FF5C77` rose pill + `"10-fold"` text | 5-tab Governance Console (`overview`, `management`, `verification`, `activity`, `performance`) with slide-out mobile nav drawer, doctor table filters, cert preview modal, approve/reject reason modals. | Sidebar drawer `<900px` (`<1024px`); `>=44px` tap targets; fix tab contrast & focus trapping across all 5 admin views. |
| **Milestone Fallback** *(Unrouted)* | `PlaceholderPage.jsx` | Standalone card (`48` lines) | Migrate `.placeholder-card` & inline SVG onto `EmptyState` / `PrimaryButton` if kept | None | Unwired fallback panel with actions to `'prediction'` or `'dashboard'`. | Single centered card; keyboard button focus. |

---

## 6. Prediction Workflow Design Plan

1. **Stage A — Initiation**: Clinician clicks **New Prediction** (`TopNavigation`), **Make Prediction** (`DashboardHome`), or **Run Prediction** on a stored record (`PatientAssessmentsPage`), pre-populating `DoctorDashboard` (`buildInitialState`) with `draft` or `initialRecord` values if returning/editing.
2. **Stage B — 11-Biomarker Structured Entry (`DoctorDashboard.jsx`)**:
   - Step 1: Compulsory `patient_reference_id` + `age` (`1–120`) + binary `sex` (`SegmentedClinicalToggle` `'demographic'`).
   - Step 2: 6 numerical labs (`ejection_fraction`, `serum_creatinine`, `serum_sodium`, `platelets`, `creatinine_phosphokinase`) inside `BiomarkerInput` with dynamic informational 2px `ReferenceRangeIndicator` (`Ref info` caption, non-blocking).
   - Step 3: 4 binary comorbidities (`anaemia`, `high_blood_pressure`, `diabetes`, `smoking`).
   - Sample buttons (`Low` / `High` / `Moderate`) remain available for walkthrough testing.
3. **Stage C — Validation & Submission (`AssessmentStickyFooter.tsx`)**:
   - Submit button remains clickable; `validate()` flags missing/invalid fields inline via `role="alert"` without blocking extreme genuine physiological labs.
   - `POST /predict` (with `/api/predict` fallback & Bearer token auto-refresh) executes frozen Logistic Regression pipeline (`time` excluded). Displays calm `LoadingState` during flight.
4. **Stage D — Dedicated Results Screen (`PredictionResultsPage.jsx`)**:
   - Transitions cleanly to `activePage = 'prediction-results'` preserving `draft` state (`onBackToForm`).
   - Displays `ProbabilityRing` with radial **`0.50` (`50%`) decision-threshold tick mark**, plain-text Risk Classification summary (`Elevated` >= `0.50` vs `Lower` < `0.50`), factor counts, non-diagnostic prototype notice, interactive diverging `ContributionChart` (`0.00` axis), collapsible `LogitMathAccordion` verifying `baseline_intercept + sum(contributions) == logit -> sigmoid(logit)`, ranked `FeatureExplanationCard`s with backend `cohort_mean` (when present) and clinical next-step notes, `PatientSupportCard`, Copy Clinical Note, Client PDF Export, and **Back to Patient Form / Start New Assessment** actions.

---

## 7. Dependency Strategy

- **Keep Existing Stack Unchanged (`0` New Packages Required)**:
  - `react@18.3.1` + `react-dom@18.3.1`, `vite@6.4.4`, `tailwindcss@4.3.0` (`@tailwindcss/vite`), `typescript@5.8.3`, `eslint@10.16.0`.
  - **Animation**: Retain installed `motion@14.14.0` (`motion/react`) — do not install legacy `framer-motion`.
  - **Icons**: Retain `lucide-react@1.81.0` — do not install `@heroicons/react`, `react-icons`, or use emoji characters.
  - **Charts & Validation**: Retain lightweight native SVG + CSS charts (`RiskIndicator`, `ContributionChart`, `DashboardHome`) and existing explicit validation helpers (`DoctorDashboard`, `apiErrorHelper.js`) — avoid adding `recharts`, `chart.js`, `@mui/material`, `formik`, `zod`, or `jspdf` (`generatePredictionReportPdf.js` and `generateCounsellingPdf.js` already ship zero-dependency PDF 1.4 export).

---

## 8. Accessibility Corrections

1. Convert clickable `div[role="button"]` elements in `WorkflowCard.tsx` and `AdminDashboard.jsx` (`L602, L624, L650, L671`) to native `<button type="button">` elements.
2. Fix contrast failures: `:root --text-muted` -> `#8496AE` (`6.20:1` dark), `.np-btn-danger` -> `#BE123C` + `#FFFFFF` (`6.29:1`), and `AdminDashboard.jsx:637` rose badge -> `#BE123C` + `#FFFFFF`.
3. Enforce mobile touch/zoom baseline: `>= 44x44px` hit targets and `16px` input font size under `@media (max-width: 768px), (pointer: coarse)`.
4. Preserve keyboard navigation: `.np-skip-link`, `:focus-visible`, modal `Tab` trapping, `Escape` close + focus return, and radiogroup arrow keys.
5. Preserve non-color-only risk cues and explicit *"Educational prototype only; not for medical decisions."* disclosures across all prediction surfaces.

---

## 9. Performance Considerations

- **Route-Level Code Splitting & Prefetching**: Preserve `React.lazy()` dynamic chunks in `App.jsx` (`DoctorDashboard`, `PredictionResultsPage`, `PatientAssessmentsPage`, `ClinicalGuidePage`, `PredictionHistoryPage`, `HeartHealthCounsellingPage`, `DoctorRegister`, `DoctorOtpVerification`, `AdminDashboard`, `CommandPalette`, `DoctorProfilePhotoModal`) alongside `prefetchRoute()` hover/focus warming.
- **SWR Cache & Zero-Duplicate Fetches**: Keep `swrCache.js` scoped invalidation (`invalidateSwrResource`) so returning to Dashboard/Assessments renders cached metrics immediately without layout shift (`SkeletonBlock`).
- **Compositor GPU Optimization**: Strip `backdrop-filter: blur(...)` from scrollable Layer-2 content cards (`neural-pulse.css`) so only Layer-1 fixed overlays carry frosted blur.
- **Responsive Image & SVG Discipline**: Keep `DoctorAvatar` aspect-safe (`object-fit: cover`) with Base64/initials fallback and avoid shipping external charting runtime bundles.

---

## 10. Prioritized Implementation Sequence (For Stages 4–7)

1. **Design Tokens & Global CSS (`neural-pulse.css`, `index.css`)**: Fix `--text-muted` root fallback, danger fill contrast, `--z-modal` standardization (`1`–`120`), Layer-2 `backdrop-filter` removal, mobile `16px` input / `44px` hit target rules, and 5-tier `@media` consolidation.
2. **Core UI Primitives (`frontend/src/components/ui/*.tsx`)**: Default `GlassCard` to `'content'`, replace `WorkflowCard` clickable `div` with `<motion.button>`, refine `Buttons` / `ClinicalInput` / `AssessmentStickyFooter` / `ConfirmDialog` / `States` parity, verify `tsc --noEmit` & `eslint src`.
3. **Shared App Shell & Navigation (`AppLayout.jsx`, `Sidebar.tsx`, `TopNavigation.tsx`, `CommandPalette.tsx`)**: Align chrome tokens, mobile drawer accessibility, and focus outlines.
4. **Doctor Dashboard (`DashboardHome.jsx`)**: Refine hero, telemetry cards, activity bar chart & distribution bar dark/light contrast, and workflow buttons.
5. **Assessment Form (`DoctorDashboard.jsx`)**: Verify 3-section responsive grid, `16px` mobile inputs, `Ref info` accessibility, sticky footer scroll clearance.
6. **Prediction Results (`PredictionResultsPage.jsx`)**: Polish Light/Dark contrast on probability hero, diverging chart, math accordion, and explanation cards.
7. **History & Patient Assessments (`PatientAssessmentsPage.jsx`, `PredictionHistoryPage.jsx`)**: Standardize table toolbar, pagination buttons (`44px` mobile), and modal dialogs.
8. **Biomarker Guide & Counselling (`ClinicalGuidePage.jsx`, `HeartHealthCounsellingPage.jsx`)**: Layer-2 surface polish and consistent prose density.
9. **Model Performance & Doctor Profile (`ModelPerformancePage.jsx`, `DoctorProfilePhotoModal.jsx`)**: Migrate ModelPerformance SVG chart hexes onto CSS tokens + reconcile `"5-Fold Stratified Cross-Validation"` accuracy across Admin/Performance views.
10. **Authentication Screens (`UnifiedLogin.jsx`, `DoctorRegister.jsx`, `DoctorOtpVerification.jsx`, `AuthPages.css`)**: Replace raw hexes (`90` occurrences) with Neural Pulse tokens, swap bespoke SVG icons for `lucide-react`, unify split shell cleanly.
11. **Admin Screens (`AdminDashboard.jsx`, `AdminDashboard.css`)**: Migrate `27` `--admin-*` variables + `z-index: 999`, convert shortcut `div[role="button"]` cards to buttons, adopt `MetricCard`/`StatusBadge`/`SkeletonBlock`, and fix `"10-fold"` -> `"5-fold"` CV copy.
12. **Responsive, A11y & Performance Final Audit**: Full viewport pass (`375px`, `768px`, `1024px`, `1440px`, `>=1600px`), `tsc`, `eslint`, production `vite build`, `@21st-dev/cli review` (if online/cached), and end-to-end regression suite verification.
