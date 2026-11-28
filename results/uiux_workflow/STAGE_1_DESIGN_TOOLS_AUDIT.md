# STAGE 1 — Design Tools Installation & Architecture Audit

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Date:** 2026-11-28  
**Scope:** Read-only repository audit of frontend architecture, dependencies, Tailwind CSS v4 setup, routing/screens, design skills, Motion (`motion/react`), compatibility, and preserved clinical/ML/auth contracts prior to Stage 2.

---

## 1. Environment, Tooling & Dependency Inventory

### 1.1 Runtime & Build Chain
| Component | Observed Value / Status | Verification Source |
| :--- | :--- | :--- |
| **Node.js / npm** | Node `v22.14.0`, npm `10.9.2` (`npm.cmd`) | `node -v`, `npm.cmd -v` |
| **Python** | Python `3.13.7` | `python --version` |
| **React / DOM** | `react@18.3.1` (`^18.3.1`), `react-dom@18.3.1` (`^18.3.1`) | `frontend/package.json`, `npm.cmd --prefix frontend list --depth=0` |
| **Vite / React Plugin** | `vite@6.4.4` (`^6.0.0`), `@vitejs/plugin-react@4.7.0` (`^4.3.4`) | `frontend/package.json`, `npm.cmd --prefix frontend list --depth=0` |
| **Tailwind CSS** | `tailwindcss@4.3.0`, `@tailwindcss/vite@4.3.0`, `postcss@8.5.30`, `autoprefixer@10.5.0` | `frontend/package.json`, `frontend/vite.config.js` |
| **Tailwind Config Mode** | Tailwind CSS v4 CSS-first setup (`@import "tailwindcss";` + `@import "./styles/neural-pulse.css";` in `frontend/src/index.css`; no legacy `tailwind.config.js/.ts`) | `frontend/src/index.css` |
| **TypeScript** | `typescript@5.8.3`, `@types/react@18.3.18`, `@types/react-dom@18.3.5` (`frontend/tsconfig.json`, strict mode on `src/types/**/*.ts` & `src/components/ui/**/*.ts(x)`, `allowJs: true`) | `frontend/tsconfig.json`, `npm.cmd --prefix frontend run typecheck` (exit `0`) |
| **ESLint** | `eslint@10.16.0`, `@eslint/js@10.0.1`, `typescript-eslint@8.74.0`, `eslint-plugin-react-hooks@7.1.1`, `eslint-plugin-react-refresh@0.5.8`, `globals@17.14.0` (`frontend/eslint.config.js`) | `frontend/eslint.config.js`, `npm.cmd --prefix frontend run lint` (exit `0`) |

### 1.2 Motion & Existing UI Libraries (Avoid Duplicate Packages)
| Library / Utility | Status & Usage | Duplicate Avoidance Finding |
| :--- | :--- | :--- |
| **`motion` (`motion/react`)** | **Already installed (`14.14.0`, `^14.14.0`)** — no extra install needed. Wrapped at root with `<MotionConfig reducedMotion="user">` in `frontend/src/main.jsx`; used across `App.jsx` (`AnimatePresence`), `AppShell.tsx`, `Sidebar.tsx`, `TopNavigation.tsx`, `DashboardHome.jsx`, `DoctorDashboard.jsx`, `PredictionResultsPage.jsx`, `ClinicalGuidePage.jsx`, `UnifiedLogin.jsx`, `DoctorRegister.jsx`, `DoctorOtpVerification.jsx`. | Do **not** install legacy `framer-motion`; keep single `motion/react` runtime. |
| **`lucide-react`** | **Already installed (`1.81.0`)** — sole vector icon system across layouts, navigation, clinical tooltips, admin tables, and modals. | Do **not** install Heroicons, React Icons, FontAwesome, or use emoji characters for structural icons. |
| **UI Primitives Layer** | Custom Neural Pulse primitives in `frontend/src/components/ui/` (23 `.tsx` components + `index.ts`, `index.js`, `CommandPalette.jsx`). | Avoid adding heavyweight UI kits (`@mui/material`, `antd`, `chakra-ui`) that conflict with `neural-pulse.css` tokens. |
| **PDF Export Utilities** | Zero-dependency pure-JS ISO 32000-1 / PDF 1.4 generators (`utils/generatePredictionReportPdf.js`, `utils/generateCounsellingPdf.js`). | Keep zero-dependency client PDF generators rather than adding `jspdf`/`pdfmake`. |

---

## 2. Design Skills Installation, Availability & Study Verification

All workspace skill directories under `.agents/skills/` and `skills-lock.json` were inspected directly, and skill markdown documentation was read prior to audit conclusions:

| Requested Skill | Availability & Disk Verification | Studied Key Guidelines & Findings |
| :--- | :--- | :--- |
| **Apple Design (`dickwu/apple-design-skill`)** | **Installed & Verified** in `.agents/skills/apple-design/` and `skills-lock.json` (`hash: c66975c691c6eb43f15c321603309b75196f162d894bbd656f9f35eedcbec959`). Contains `SKILL.md` (425 lines), `references/cross-platform.md`, `references/code-audit.md`, `references/heritage.md`, `references/hig-lookup.md`, and 123 Apple HIG markdown files under `references/hig/`. | Studied `SKILL.md`, `cross-platform.md`, `accessibility.md`, `liquid-glass.md`, `motion.md`, `dark-mode.md`, `entering-data.md`, `machine-learning.md`, `charting-data.md`. Key rules: 5-lens audit order, WCAG `4.5:1` / `3:1` contrast, `44x44 pt` mobile & `28x28 pt` desktop controls, 2-layer Liquid Glass separation (blur only on functional chrome/modals, opaque surfaces for content), optional/cancellable motion, dynamic validation, and ML uncertainty disclosure. |
| **Apple Design (`emilkowalski/skills`)** | **Not Currently Present on Disk (Gap / Conflict)**. Both `emilkowalski/skills --skill apple-design` and `dickwu/apple-design-skill` target the identical skill name and path `.agents/skills/apple-design/`, where `dickwu/apple-design-skill` currently occupies `skills-lock.json`. Running `npx.cmd --yes skills list` inside the offline sandbox failed with `ENOTFOUND registry.npmjs.org`. | Cannot be co-installed inside `.agents/skills/apple-design/` without overwriting `dickwu/apple-design-skill`. Installing it separately requires explicit network permission (`BypassSandbox`) and non-colliding storage; we do **not** claim its live files are installed/read in this session. |
| **UI UX Pro Max (`nextlevelbuilder/agent-skills` -> `nextlevelbuilder/ui-ux-pro-max-skill`)** | **Installed & Verified** across 7 directories in `.agents/skills/` (`ui-ux-pro-max`, `design-system`, `ui-styling`, `design`, `brand`, `banner-design`, `slides`) and locked in `skills-lock.json`. Offline CLI verified (`scripts/search.py` executed with exit `0`). | Studied `ui-ux-pro-max/SKILL.md`, `references/quick-reference.md`, `references/pro-rules.md`, `design-system/SKILL.md`, `ui-styling/SKILL.md`, `design/SKILL.md`, `brand/SKILL.md`. Note: generic `"clinical healthcare analytics"` heuristic suggests light Neumorphism (`#0891B2`), whereas CardioPredict must intentionally retain its dark-first Neural Pulse clinical token system (`neural-pulse.css`) while enforcing the priority checklist (contrast `>=4.5:1`, visible focus, SVG icons, `prefers-reduced-motion`, responsive `375px–1440px`, non-color-only state cues). |
| **21st.dev Official Skill (`21st-dev/skill`)** | **Installed & Verified** across 7 directories in `.agents/skills/` (`21st-ai`, `21st-cli-use`, `21st-design-sync`, `21st-registry`, `21st-ui-build`, `21st-ui-explore`, `21st-ui-review`) and locked in `skills-lock.json`. Local design context `.21st/design.json` and `.21st/DESIGN.md` are present. | Studied all CLI/UI workflow docs (`21st-ui-build`, `21st-ui-review`, `21st-cli-use`, `21st-ui-explore`, `21st-design-sync`, `21st-ai`, `21st-registry`). **CLI Limitation Observed:** `@21st-dev/cli` is not in `frontend/node_modules`, `21st` is not installed on global `PATH`, and `npx --offline @21st-dev/cli` returned `ENOTCACHED` inside the offline sandbox. |

---

## 3. Frontend Architecture, Component Structure & Routing

### 3.1 Application Routes & Major Screens (`frontend/src/App.jsx`)
State-driven SPA routing inside `App.jsx`, wrapped in `PageErrorBoundary`, `Suspense`, and `AnimatePresence`:

1. **Unauthenticated & Role Portals (`!doctorUser`, controlled by `authMode`)**
   - `login` -> `UnifiedLogin.jsx` (Doctor + Admin single login entry + forgot-password OTP flow)
   - `register` -> `DoctorRegister.jsx` (Physician registration with license metadata & document upload)
   - `otp` -> `DoctorOtpVerification.jsx` (6-digit email verification & resend cooldown)
   - `admin` -> `AdminDashboard.jsx` (`AdminDoctorVerification.jsx` re-export; tabs: `overview`, `management`, `verification`, `activity`, `performance`)
2. **Authenticated Physician Workspace (`doctorUser`, controlled by `activePage` inside `AppLayout.jsx` / `AppShell.tsx`)**
   - `dashboard` -> `DashboardHome.jsx` (Doctor Dashboard & workflow launchpad)
   - `prediction` -> `DoctorDashboard.jsx` (`embedded={true}`; 11-biomarker Patient Risk Assessment form with reference indicators and sample profiles)
   - `prediction-results` -> `PredictionResultsPage.jsx` (Probability ring, log-odds contribution chart/cards, math accordion, patient support guidance, PDF report export)
   - `assessments` -> `PatientAssessmentsPage.jsx` (Search/filter/CRUD stored assessments + trigger prediction)
   - `history` -> `PredictionHistoryPage.jsx` (Prediction audit history log, modal inspection, deletion)
   - `parameters` -> `ClinicalGuidePage.jsx` (Biomarker reference guide for all 11 features)
   - `counselling` -> `HeartHealthCounsellingPage.jsx` (Structured patient lifestyle guide & PDF export across 6 domains)
3. **Standalone Page Modules Present on Disk (Unrouted by `App.jsx` active view switcher)**
   - `frontend/src/pages/ModelPerformancePage.jsx` (Model evaluation benchmark module — currently not imported by `App.jsx` or `AdminDashboard.jsx`)
   - `frontend/src/pages/PlaceholderPage.jsx` (Milestone fallback view)

### 3.2 Component & Styling Inventory
- **Layout & Theme**: `layouts/AppLayout.jsx` (composes `AppShell.tsx`), `context/ThemeContext.jsx` (persists `app_theme`, toggles `.dark` / `data-theme`, syncs `<meta name="theme-color">`), `styles/neural-pulse.css` (obsidian dark + Clinical Frost light CSS variables, spacing, typography, z-index tokens), `AuthPages.css`, `AdminDashboard.css`.
- **Legacy Feature Components (`frontend/src/components/`)**: `DoctorAvatar.jsx`, `DoctorProfilePhotoModal.jsx`, `MedicalAiVisualizer.jsx`, `OtpWaitingVisualizer.jsx`, `PatientSupportCard.jsx`, `ThemeToggle.jsx`.
- **Typed UI Primitives (`frontend/src/components/ui/` — 26 files)**: `AmbientBackground.tsx`, `AppShell.tsx`, `AssessmentStickyFooter.tsx`, `Buttons.tsx`, `ClinicalInput.tsx`, `ClinicalTooltip.tsx`, `CommandPalette.tsx` (+ `CommandPalette.jsx` re-export), `ConfirmDialog.tsx` (`ModalDialog`, `ModalCloseButton`), `ContributionChart.tsx`, `FeatureExplanationCard.tsx`, `GlassCard.tsx`, `LogitMathAccordion.tsx`, `MetricCard.tsx`, `PageHeader.tsx`, `PageTransition.tsx`, `ReferenceRangeIndicator.tsx`, `RiskIndicator.tsx`, `SegmentedClinicalToggle.tsx`, `Sidebar.tsx`, `States.tsx`, `StatusBadge.tsx`, `TopNavigation.tsx`, `WorkflowCard.tsx`, `index.ts`, `index.js`.
- **Services, Types & Utilities**: `types/clinical.ts`, `services/assessmentStore.js`, `apiConfig.js`, `utils/apiErrorHelper.js`, `utils/biomarkerMetadata.js`, `utils/featureExplanations.js`, `utils/generateCounsellingPdf.js`, `utils/generatePredictionReportPdf.js`, `utils/prefetch.js`, `utils/supportiveGuidance.js`, `utils/swrCache.js`.

### 3.3 Vite Proxy & Backend API Endpoints (`vite.config.js` & FastAPI Routers)
- **Vite Proxy (`/api` prefix rewritten, plus direct path forwarding to `http://127.0.0.1:8000`)**: `/api`, `/auth`, `/admin`, `/predict`, `/predict-ann`, `/health`, `/db-health`, `/dashboard`, `/assessments`.
- **Core & ML (`main.py`)**: `/`, `/health`, `/api/health`, `/db-health`, `/api/db-health`, `/health/db`, `/predict`, `/api/predict`, `/predict-ann`, `/api/predict-ann`, SPA fallback `/{full_path:path}`.
- **Auth (`auth/router.py`)**: `/register`, `/send-otp`, `/resend-otp`, `/verify-otp`, `/register-json`, `/login`, `/refresh`, `/logout`, `/me`, `/profile-photo`, `/profile-photo/{doctor_id}`.
- **Admin (`admin/router.py`)**: `/login`, `/me`, `/forgot-password`, `/verify-reset-otp`, `/reset-password`, `/overview`, `/dashboard/summary`, `/dashboard/recent-activity`, `/doctor-activity`, `/doctors/{doctor_id}/activity`, `/model-performance`, `/doctors`, `/doctors/pending`, `/doctors/{doctor_id}`, `/doctors/{doctor_id}/document`, `/doctors/{doctor_id}/approve`, `/doctors/{doctor_id}/reject`, `/doctors/{doctor_id}/toggle-active`.
- **Clinical (`clinical/router.py`)**: `/assessments`, `/assessments/{assessment_id}`, `/assessments/{assessment_id}/predictions`, `/dashboard/summary`, `/dashboard/recent-assessments`, `/dashboard/recent-predictions`, `/dashboard/prediction-distribution`, `/dashboard/model-usage`, `/history`, `/dashboard/stats`.

---

## 4. Compatibility Assessment & Technical Findings

1. **Stack Compatibility (Verified Healthy)**: React `18.3.1`, Vite `6.4.4`, Tailwind CSS `4.3.0`, TypeScript `5.8.3`, ESLint `10.16.0`, and `motion` `14.14.0` operate cleanly together; `tsc --noEmit` and `eslint src` both pass with exit `0`.
2. **Type Checking Scope**: `frontend/tsconfig.json` enforces strict TypeScript across `src/types/**/*.ts` and `src/components/ui/**/*.tsx`, while setting `allowJs: true, checkJs: false` so `.jsx` page modules continue compiling and remain backward-compatible with existing tests.
3. **Auth Page Dark Mode Override**: `UnifiedLogin.jsx` and `DoctorRegister.jsx` force `document.documentElement.classList.add('dark')` on mount and restore prior `app_theme` on unmount, creating an intentional dark auth surface paired with dual light/dark clinical workspaces.
4. **Skill / CLI Constraints**:
   - `emilkowalski/skills` shares `.agents/skills/apple-design/` with `dickwu/apple-design-skill` and is currently absent from disk; offline sandbox blocks npm/GitHub network installation.
   - `@21st-dev/cli` is unavailable offline (`ENOTCACHED`) unless run in an online environment with `npx @21st-dev/cli` and (for remote component registry search) authenticated via `21st login` / `TWENTYFIRST_TOKEN`.

---

## 5. Preserved Functionality (Non-Negotiable Contracts)

- **Production ML Models & Decision Boundary**: Keep `models/logistic_regression_pipeline.joblib` (`0.50` probability threshold) and `models/ann_model.pth` unmodified; never retrain or alter backend inference math.
- **Exact Clinical Input Schema (`PatientData`)**: Compulsory `patient_reference_id` / `patient_reference` plus all 11 baseline features (`age`, `anaemia`, `creatinine_phosphokinase`, `diabetes`, `ejection_fraction`, `high_blood_pressure`, `platelets`, `serum_creatinine`, `serum_sodium`, `sex`, `smoking`), intentionally excluding `time` to prevent target leakage.
- **Explainability & Validation Semantics**: Preserve exact per-feature log-odds reconstruction (`models/lr_explainer.py`), informational reference anchors (`biomarkerMetadata.js`) that never block valid out-of-range inputs, and the educational-prototype notice.
- **Auth, Persistence & Role Flows**: Preserve Argon2id (+ PBKDF2 fallback in `auth/security.py`), JWT + refresh token rotation, email OTP verification, admin physician verification/approval endpoints, and PostgreSQL / SQLite fallback persistence (`assessmentStore.js`).

---

## 6. Recommended Next Steps (Stage 2 Ready)

1. Confirm whether to proceed to **Stage 2** using the verified local skill suite (`dickwu/apple-design-skill`, `nextlevelbuilder/ui-ux-pro-max-skill`, `21st-dev/skill`) or first permit network access (`BypassSandbox`) to fetch `emilkowalski/skills` (in a non-colliding directory) and `@21st-dev/cli`.
2. In Stage 2, formalize and validate the unified Neural Pulse token architecture, dark/light contrast compliance (`>= 4.5:1`), 2-layer Liquid Glass hierarchy, and layout rhythm before touching screen code.
