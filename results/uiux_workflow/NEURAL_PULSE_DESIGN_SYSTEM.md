# NEURAL PULSE — Design System Architecture Specification

**Project:** CardioPredict — Heart Failure Mortality Risk Predictor  
**Stage:** 2 — Design System Research & Specification (No Page / ML / Backend Code Modified)  
**Design Identity:** **NEURAL PULSE — Next-Generation Clinical Intelligence Console**  
**Primary Grounding:** [STAGE_1_DESIGN_TOOLS_AUDIT.md](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/results/uiux_workflow/STAGE_1_DESIGN_TOOLS_AUDIT.md), Apple Design HIG (`dickwu/apple-design-skill`), UI UX Pro Max (`nextlevelbuilder/ui-ux-pro-max-skill`), 21st.dev skills (`21st-dev/skill`), and live codebase inspection.

---

## 1. Existing Design Foundation Audit

Direct inspection across styling, theme state, and primitives (`frontend/src/`) revealed both strong foundations and concrete defects to standardize in later stages:

| Artifact Audited | Observed Metrics & Patterns | Identified Conflicts, Duplications & Gaps |
| :--- | :--- | :--- |
| **`frontend/src/styles/neural-pulse.css`** | `4,360` lines; `126` custom property declarations (`78` unique `--*` variables); `@media (prefers-reduced-motion: reduce)`, `(prefers-reduced-transparency: reduce)`, `(prefers-contrast: more)`, and `@media (pointer: coarse), (max-width: 768px)` already present. | 1. **Root Muted Token AA Failure:** `:root` sets `--text-muted: #64748B` (`3.93:1` on `#0B1220`, `3.96:1` on `#0B1120`, failing WCAG AA `4.5:1`), later overridden in `html.dark, [data-theme="dark"]` to `#8496AE` (`6.20:1`).<br>2. **Content-Layer Blur Creep:** `.np-page-header` (`L1254`), `.np-hero-card` (`L1313`), `.np-metric-card` (`L1464`), `.np-workflow-card` (`L1664`), `.assessment-intro-card` (`L1898`), `.assessment-form-card` (`L1939`), and `.pr-empty-card` (`L2523`) still apply `backdrop-filter: blur(18px–24px)` (`14` distinct blur formulas across file).<br>3. **Redundant Aliases & Scattered Media Queries:** Legacy compat aliases (`--surface-card`, `--surface-border`, `--blue-primary`, etc.) and `11` unstandardized `@media` breakpoints (`500px`, `600px` duplicated at `L2694`/`L4006`, `640px`, `720px`, `780px` duplicated at `L2924`/`L4176`, `960px`).<br>4. **Danger Button Contrast:** `.np-btn-danger` (`L495`) pairs `#FFFFFF` with `#FF2E54` (`3.64:1`, below AA `4.5:1` for regular text).<br>5. **Touch Input Sizing:** `.np-input` (`L2108-2114`) sets `min-height: 42px` and `font-size: 0.9rem` (`14.4px`), risking iOS auto-zoom and falling 2px shy of the `44px` mobile floor. |
| **`frontend/src/AuthPages.css`** | `1,774` lines; permanently dark visual theme matching `#04070D`/`#070D18`; honors `prefers-reduced-motion` and `prefers-reduced-transparency`. | Defines **`0` CSS custom properties**, embeds `90` raw hex literals (`27` unique colors), uses `backdrop-filter: blur(16px/24px)`, and introduces bespoke breakpoints (`480px`, `991px`, `992px`, `1200px`). |
| **`frontend/src/AdminDashboard.css`** | `1,039` lines; supports light (`html:not(.dark)`) and dark palettes (`--admin-text-subtle: #8496AE`). | Defines **`27` duplicated `--admin-*` variables** (`52` definitions), `51` raw hex literals (`40` unique), **`z-index: 999`** (outside `--z-base`..`--z-popover` scale), and custom breakpoints (`520px`, `860px`, `900px`, `1400px`). |
| **`frontend/src/AdminDashboard.jsx`** | Uses `ModalDialog` & `ModalCloseButton` for overlays and Lucide icons in newer controls. | **Accessibility Defect:** 4 quick-action shortcut cards (`L599–L674`) still render clickable `<div role="button" tabIndex={0}>` (handling `Enter` only, missing `Space`) instead of `<button type="button">`; badge (`L637`) uses `#fff` on `--admin-rose` (`#FF5C77` -> `3.05:1` fail); benchmark subtext (`L685`) states `"10-fold CV validation metrics"` whereas `ModelPerformancePage.jsx` documents `"5-Fold Stratified Cross-Validation"`. |
| **`frontend/src/components/ui/`** | `26` files (`23` typed `.tsx` primitives + `index.ts`, `index.js`, `CommandPalette.jsx`). | 1. **`GlassCard.tsx` (`L23`)** defaults `variant = 'glass'` (blurred Layer 1) instead of `variant = 'content'` (opaque Layer 2).<br>2. **`WorkflowCard.tsx` (`L43–L62`)** renders `<motion.div role="button" tabIndex={0}>` when clickable instead of `<motion.button type="button">`. |
| **`frontend/src/context/ThemeContext.jsx`** & **`index.css`** | Clean `app_theme` (`dark` default / `light` option) sync to `.dark`, `data-theme`, and `<meta name="theme-color">` (`#04070D` / `#F2F6FC`); Tailwind v4 loaded cleanly via `@import "tailwindcss";`. | Intentionally dark auth screens (`UnifiedLogin.jsx`, `DoctorRegister.jsx`) force `.dark` on mount and restore user preference on unmount. Documented behavior; keep auth tokens synchronized via CSS vars. |

---

## 2. Final Visual Identity

**Theme Thesis:** *An Apple-disciplined dark clinical intelligence console — calm obsidian depth, sharp tabular biometrics, restrained frosted chrome strictly on floating navigation, and unambiguous clinical risk communication that never sensationalizes or obscures model uncertainty.*

- **Primary Dark Appearance ("Neural Pulse Obsidian")**: Deep Space Obsidian canvas (`#04070D`), layered primary (`#070D18`), elevated glass base (`#0B1120`), and secondary surface (`#101827` / `#0B1220`) with luminous cyan (`#00F0FF`), pulse blue (`#0072FF`), and neural violet (`#8B5CF6`) accents reserved for interactive hierarchy and telemetry highlights.
- **Coordinated Light Appearance ("Clinical Frost")**: Clean frosted sapphire-white canvas (`#F2F6FC`), crisp card sheets (`#FFFFFF`), darkened high-contrast cyan (`#0369A1`), blue (`#005AD6`), and violet (`#6D28D9`) accents so day-shift clinicians experience identical hierarchy without glare or contrast regression.
- **Primary CTA Gradient**: `linear-gradient(135deg, #00E5FF 0%, #0072FF 100%)` paired with obsidian ink (`#030712` / `#04070D`), achieving `13.11:1` contrast over `#00E5FF` and `4.66:1` over `#0072FF` (avoiding white text `#FFFFFF`, which fails at `1.54:1` on `#00E5FF` and `4.33:1` on `#0072FF`).
- **Clinical Semantic Discipline**: `--risk-low` (`#10B981` dark / `#047857` light), `--risk-moderate` (`#F59E0B` dark / `#B45309` light), and `--risk-high` (`#FF2E54` fill / `#FF5C77` dark text / `#BE123C` light) are reserved **exclusively** for clinical risk stratification and reference status, always accompanied by icon and/or explicit text labels (`accessibility.md`, `color.md`).

---

## 3. Dark Theme Tokens & WCAG Verification

| Role | Token | Value | Measured WCAG Contrast (on `#0B1220` / `#0B1120` / `#04070D`) | Usage Rule |
| :--- | :--- | :--- | :--- | :--- |
| **Deep Void Canvas** | `--bg-void` | `#04070D` | — | Root viewport backdrop |
| **Primary Surface** | `--bg-primary` | `#070D18` | — | Workspace frame / header backdrop |
| **Elevated Surface** | `--surface-card-content` | `rgba(11, 17, 32, 0.94)` (`#0B1120` base) | — | Layer 2 opaque cards, forms, tables |
| **Secondary Surface** | `--bg-secondary` | `#101827` *(or `#0B1220` compat)* | — | Nested panels, inputs, chart tracks |
| **Glass Overlay Surface** | `--surface-glass` | `rgba(11, 17, 32, 0.78)` | — | Layer 1 Sidebar, TopNav, StickyFooter |
| **Elevated Modal Surface** | `--surface-elevated` | `rgba(22, 33, 55, 0.86)` | — | CommandPalette, Modals, Dropdowns |
| **Hover Surface** | `--surface-hover` | `rgba(30, 45, 68, 0.85)` | — | Interactive row / control hover |
| **Primary Foreground** | `--text-primary` | `#F8FAFC` | **`17.89:1`** / `18.00:1` / `19.27:1` | Headings, values, active labels (AA/AAA) |
| **Secondary Foreground** | `--text-secondary` | `#94A3B8` | **`7.30:1`** / `7.34:1` / `7.86:1` | Descriptions, subtitles, helper copy (AA/AAA) |
| **Muted Foreground** | `--text-muted` | **`#8496AE`** *(replaces `#64748B`)* | **`6.20:1`** / `6.24:1` / `6.68:1` | Captions, axis ticks, table headers (`>= 4.5:1` PASS; legacy `#64748B` failed at `3.93:1`) |
| **Electric Cyan Accent** | `--accent-cyan` | `#00F0FF` | **`13.29:1`** / `13.37:1` / `14.32:1` | Focus rings, primary active icons, highlights |
| **Pulse Blue Accent** | `--accent-blue` | `#0072FF` *(text alias `#60A5FA`)* | `#0072FF` = `4.32:1` (UI/gradient only) | Gradients, borders, large displays; small text uses `#60A5FA` |
| **Neural Violet Accent** | `--accent-violet` | `#8B5CF6` *(text alias `#A78BFA`)* | `#8B5CF6` = `4.42:1` (UI only) | Secondary telemetry glow; badge text uses `#A78BFA` |
| **Low Risk / Safe** | `--risk-low` | `#10B981` | **`7.38:1`** / `7.42:1` / `7.95:1` | Negative logit bars, lower risk badge (paired with text) |
| **Moderate Risk** | `--risk-moderate` | `#F59E0B` | **`8.72:1`** / `8.77:1` / `9.39:1` | Borderline band (`0.35–0.4999`) |
| **High Risk** | `--risk-high` / `--risk-high-text` | `#FF2E54` / `#FF5C77` | `5.15:1` / **`6.28:1`** (`#FF5C77`) | Elevated tier (`>= 0.50`); use `#FF5C77` for small text and `#BE123C` or obsidian ink for solid button fills |
| **Borders** | `--border-subtle` / `--border-glow` | `rgba(148,163,184,0.14)` / `rgba(0,240,255,0.18)` | — | Hairline separation + hover/active halo |

---

## 4. Light Theme Tokens ("Clinical Frost") & WCAG Verification

Light mode (`html:not(.dark)`) shares the identical semantic contract and `<meta name="theme-color" content="#F2F6FC">`:

| Role | Token | Value | Measured WCAG Contrast (on `#FFFFFF` / `#F8FAFD` / `#F2F6FC`) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Canvas** | `--bg-void` | `#F2F6FC` | — | Cool clinical frost viewport |
| **Primary Surface** | `--bg-primary` | `#F8FAFD` | — | Workspace frame |
| **Content Surface** | `--bg-secondary` / `--surface-card-content` | `#FFFFFF` / `rgba(255,255,255,0.96)` | — | Crisp high-contrast clinical panels |
| **Glass Surface** | `--surface-glass` | `rgba(255, 255, 255, 0.84)` | — | Functional chrome frost layer |
| **Primary Ink** | `--text-primary` | `#0B1324` | **`18.54:1`** / `17.73:1` / `17.09:1` | Headings, values, active copy |
| **Secondary Ink** | `--text-secondary` | `#475569` | **`7.58:1`** / `7.25:1` / `6.99:1` | Body descriptions |
| **Muted Ink** | `--text-muted` | `#52627A` | **`6.20:1`** / `5.93:1` / `5.72:1` | Captions, axis ticks, table headers |
| **Cyan Accent (AA)** | `--accent-cyan` | `#0369A1` | **`5.93:1`** / `5.67:1` / `5.47:1` | Replaces luminous `#00F0FF` on white |
| **Blue / Violet Accents** | `--accent-blue` / `--accent-violet` | `#005AD6` / `#6D28D9` | **`6.12:1`** / **`7.10:1`** on `#FFFFFF` | Interactive highlights & secondary tags |
| **Low / Moderate / High Risk** | `--risk-low` / `--risk-moderate` / `--risk-high` | `#047857` / `#B45309` / `#BE123C` | **`5.48:1`** / **`5.02:1`** / **`6.29:1`** | All `>= 4.5:1` AA across all three light surfaces |
| **Light CTA Contrast** | `.np-btn-primary` | `linear-gradient(135deg, #00E5FF 0%, #0072FF 100%)` | Obsidian `#030712` label (`>= 4.66:1`) | Same gradient with dark obsidian text preserves AA; danger fills use `#BE123C` with `#FFFFFF` (`6.29:1`) |

```css
/* Unified Core CSS Token Pattern (Dark-first + Clinical Frost Override) */
:root,
html.dark,
[data-theme="dark"] {
  --bg-void: #04070D;
  --bg-primary: #070D18;
  --bg-secondary: #101827;
  --surface-glass: rgba(11, 17, 32, 0.78);
  --surface-card-content: rgba(11, 17, 32, 0.94);
  --surface-elevated: rgba(22, 33, 55, 0.86);
  --border-glow: rgba(0, 240, 255, 0.16);
  --border-subtle: rgba(148, 163, 184, 0.14);
  --accent-cyan: #00F0FF;
  --accent-blue: #0072FF;
  --accent-violet: #8B5CF6;
  --text-primary: #F8FAFC;
  --text-secondary: #94A3B8;
  --text-muted: #8496AE;
  --risk-low: #10B981;
  --risk-moderate: #F59E0B;
  --risk-high: #FF2E54;
  --risk-high-text: #FF5C77;
}
```

---

## 5. Typography Scale & Tabular Numerals

- **Font Stacks**:
  - **Sans (`--font-sans`)**: `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", system-ui, sans-serif` (weights `400`, `500`, `600`, `700`; **prohibit Ultralight/Thin/Light weights `< 400`** per Apple HIG `typography.md`).
  - **Monospace (`--font-mono`)**: `ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace` (for Patient IDs, logit math expressions, API codes).
- **Mandatory Tabular Numerals (`.np-tabular` -> `font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1;`)**:
  - Prediction probability gauges (`52.4%`, `0.50` threshold marker) and KPI tiles
  - Patient Reference Identifiers (`PT-2026-042`), Assessment Codes (`ASM-2026-0001`), dates & timestamps
  - All 11 numerical biomarker inputs, reference bounds (`50–70%`), table columns, and logit contribution magnitudes (`-1.145`).

| Role | Token | Size | Weight | Line Height | Tracking | Target Use |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / Hero Probability** | `--type-hero` | `clamp(1.75rem, 2.8vw, 2.35rem)` (`28–37.6px`) | `700` | `1.12` | `-0.025em` | Prediction probability ring center, Dashboard hero headline |
| **KPI Metric Value** | `--type-kpi` | `clamp(1.5rem, 2.2vw, 2rem)` (`24–32px`) | `700` | `1.15` | `-0.02em` | MetricCard numerals (`.np-tabular`) |
| **Page Heading (`h1/h2`)** | `--type-title-1` | `clamp(1.25rem, 1.8vw, 1.625rem)` (`20–26px`) | `600–700` | `1.22` | `-0.02em` | `TopNavigation` title, `PageHeader` title (replaces oversized banners) |
| **Section Heading (`h2/h3`)** | `--type-title-2` | `1.125rem` (`18px`) | `600` | `1.30` | `-0.015em` | Clinical form steps, panel headers |
| **Card Title (`h3/h4`)** | `--type-title-3` | `1.0rem` (`16px`) | `600` | `1.35` | `-0.01em` | WorkflowCard, FeatureExplanationCard, Dialog title |
| **Body / Clinical Copy** | `--type-body` | `0.9375rem` (`15px` desktop; **`16px`** form inputs on `<768px`) | `400` | `1.50–1.55` | `0` | Paragraphs, clinical explanations, counselling copy |
| **UI Labels / Controls** | `--type-subhead` | `0.875rem` (`14px`) | `500–600` | `1.35` | `0` | Form labels, buttons, nav items, table cells |
| **Captions / Helper / Badges** | `--type-caption` | `0.78125rem` (`12.5px`, min `12px`) | `500–600` | `1.40` | `+0.01em` | Units, ref-range hints, status chips |
| **Micro Meta / Table TH** | `--type-micro` | `0.75rem` (`12px` floor; avoid `<11px`) | `600` | `1.30` | `+0.05em` | Uppercase table column headers (`--text-muted` `#8496AE` / `#52627A`) |

---

## 6. Spacing, Layout, Borders, Shadows & Z-Index System

- **4pt / 8pt Grid Tokens**: `--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-5: 20px`, `--space-6: 24px`, `--space-8: 32px`, `--space-10: 40px`, `--space-12: 48px`.
- **Shell Geometry & Gutters**:
  - Expanded Sidebar: **`272px`** | Collapsed Icon Sidebar: **`80px`** | Mobile Drawer: **`268px`**
  - Sticky Top Navigation Height: **`72px`** min-height (+ `env(safe-area-inset-top)`)
  - Page Container Max-Width: **`1440px`** centered (`1280px` optimal reading grid on forms/results), horizontal gutter `clamp(16px, 2.5vw, 32px)`
  - Card Internal Padding: `24px` (`--space-6`) desktop, `16px` (`--space-4`) mobile; Section gap `24px–32px`; Form field grid gap `16px–20px`.
- **Borders, Radii & Elevation**:
  - Border thickness: `1px` solid (`--border-subtle` / `--border-glow`), `2px` only for `:focus-visible` outlines and active chart/reference accents (`border-left: 3px`).
  - Radii: `--radius-sm: 8px` (badges/chips), `--radius-md: 12px` (inputs/buttons), `--radius-lg: 16px` (cards), `--radius-xl: 22px` (hero/modals), `--radius-pill: 9999px` (status pills).
  - Shadows: soft ambient drop shadow + crisp `inset 0 1px 0 rgba(255,255,255,0.06)` top edge highlight (`--shadow-card-sm`, `--shadow-glass`, `--shadow-elevated`). Avoid bright neon multi-spread glows.
- **Canonical Z-Index Scale (Consolidating Legacy `z-index: 999`)**:
  - `--z-base: 1` (main content, spotlight hover layers)
  - `--z-sticky: 35` (`AssessmentStickyFooter`, sticky table headers)
  - `--z-chrome: 45` (`TopNavigation`)
  - `--z-backdrop: 60` (mobile drawer scrim, dropdown scrims)
  - `--z-sidebar: 70` (`Sidebar` navigation rail / drawer)
  - `--z-modal: 90` (`ModalDialog`, `ConfirmDialog`, `CommandPalette`, Admin overlays — replacing `AdminDashboard.css`'s `z-index: 999`)
  - `--z-popover: 110` (`ClinicalTooltip`, toasts)
  - `--z-skip: 120` (`.np-skip-link`)

---

## 7. Strict Two-Layer Glassmorphism & Surface Hierarchy

Per Apple HIG `liquid-glass.md` ("Don't use Liquid Glass in the content layer"), **never stack blur over blur**:

| Layer | Purpose & Components | Surface Class & Material Spec | Prohibited |
| :--- | :--- | :--- | :--- |
| **Layer 1 — Functional Chrome** | `Sidebar`, `TopNavigation`, `AssessmentStickyFooter`, `ModalDialog`, `CommandPalette` | `.np-surface-glass` / `.np-surface-elevated`: `--surface-glass` (`rgba(11,17,32,0.78)` dark / `rgba(255,255,255,0.84)` light), `backdrop-filter: blur(20px–24px) saturate(165%)`, `1px` border + top inset hairline. Degrades to opaque `--bg-secondary` under `@media (prefers-reduced-transparency: reduce)`. | Never place vibrant neon fills behind translucent bars that drop label contrast `< 4.5:1`. |
| **Layer 2 — Clinical Content** | `GlassCard variant="content"`, `MetricCard`, `WorkflowCard`, Forms (`DoctorDashboard`), Tables (`PatientAssessmentsPage`, `PredictionHistoryPage`, `AdminDashboard`), `ContributionChart`, `FeatureExplanationCard`, `LogitMathAccordion` | `.np-surface-content` / `.np-surface-subtle`: High-opacity standard surface (`--surface-card-content: rgba(11,17,32,0.94)` dark / `rgba(255,255,255,0.96)` light), **no `backdrop-filter`**, subtle `1px` `--border-subtle` + `--shadow-card-sm`. | **Remove** existing `backdrop-filter: blur(18–24px)` currently on `.np-metric-card`, `.np-workflow-card`, `.assessment-intro-card`, `.assessment-form-card`, `.np-hero-card`, `.np-page-header`, and `.pr-empty-card`. |

---

## 8. Component Design Specifications

Extend existing typed primitives in `frontend/src/components/ui/` — do **not** create duplicate wrapper libraries:

| Component & File | Default | Hover | Focus-Visible | Active / Pressed | Disabled / Loading | Mobile Behavior |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary CTA** (`Buttons.tsx`) | `#00E5FF -> #0072FF`, `#030712` text, `min-h: 40px` (`46px` lg) | `+8%` bright shift, `translateY(-1px)`, subtle halo | `2px solid var(--accent-cyan)`, `offset: 2px` | `scale(0.97)` (`90ms`) | `opacity: 0.52`, `.np-btn-spinner`; kept enabled pre-submit | `min-height: 44px`, full-width option in sticky bars |
| **Secondary / Danger Button** (`Buttons.tsx`) | Secondary `--surface-elevated` + `--border-strong`; Danger `#BE123C` + `#FFFFFF` (`6.29:1`) *(fix from `#FF2E54`)* | `--surface-hover` / `#9F1239`, `border-glow` | `2px solid var(--accent-cyan)` | `scale(0.97)` | `opacity: 0.52`, `cursor: not-allowed` | `min-height: 44px` |
| **Icon Button** (`Buttons.tsx`) | `36x36px` (`IconButton` requires `aria-label`) | `--surface-hover`, bright stroke | `2px solid var(--accent-cyan)` | `scale(0.95)` | `opacity: 0.5` | Expands to **`44x44px`** hit target |
| **Inputs & Numeric Biomarkers** (`ClinicalInput.tsx`, `.np-input`) | `--bg-secondary`, `1px` `--border-subtle`, `--text-primary`, `.np-tabular`, integrated 2px reference track | `--border-strong` | `border: --accent-cyan`, `3px` soft cyan ring | Caret active; non-blocking range hint | Dashed subtle fill, `opacity: 0.6` | **`min-height: 44px`**, **`font-size: 16px` (`1rem`)** to stop iOS zoom, numeric/decimal `inputMode` |
| **Segmented Clinical Toggle** (`SegmentedClinicalToggle.tsx`) | `role="radiogroup"` 2-pill container (`min-h: 44px`), sliding `motion.span layoutId` | Subtle border cyan highlight | `2px` outer outline on active radio pill | `scale(0.98)` + spring thumb glide | `opacity: 0.52`, keys blocked | Full column width, `44px+` height |
| **Select Controls** (`.np-select`) | Same shell as `.np-input` with native `<select>` | `--border-strong` | Cyan ring `2px` | Native picker sheet | `opacity: 0.55` | `min-height: 44px`, `16px` font |
| **Cards (`GlassCard`, `MetricCard`, `WorkflowCard`)** | Switch `GlassCard` default `variant` to `'content'`; convert interactive `WorkflowCard` to `<motion.button>` | Optional `hoverable`: `--border-glow`, `translateY(-2px)`, cursor spotlight via DOM CSS vars | Visible focus outline on interactive cards | Subtle press `scale(0.99)` | `MetricCard loading`: `np-skeleton-inline` | Stacks to 1 column (`gap: 16px`), cursor spotlight disabled on coarse pointer |
| **Status Badges** (`StatusBadge.tsx`) | Pill radius, `12px–12.5px` semibold, optional dot + icon + text label | Static (`pointer-events: auto` only if wrapped in button) | N/A | N/A | N/A | Wraps cleanly; concise 1–3 word labels |
| **Tables** (`.np-table-wrap` / `.np-table`) | Crisp 1px row dividers, `uppercase` `12px` muted headers, `.np-tabular` values | `--surface-hover` row tint | Keyboard focusable action buttons (`>=36px`/`44px`) | Row modal open trigger | Skeleton rows on async fetch | Horizontal scroll container with visible subtle edge or mobile card stacking `<768px` |
| **Tooltips** (`ClinicalTooltip.tsx`) | `HelpCircle` button (`24px` / expanded `36–44px` touch hit area) | Opens floating `--surface-elevated` bubble | Opens on `:focus`, closes on `Blur`/`Escape`, links `aria-describedby` | Tap toggles open state | Hidden when empty | Constrains tooltip width to viewport margin (`max-width: calc(100vw - 32px)`) |
| **Modals & Command Palette** (`ConfirmDialog.tsx`, `CommandPalette.tsx`) | Layer-1 frosted glass dialog (`--z-modal: 90`), backdrop blur `8–10px` | Close button hover highlight | Traps `Tab`/`Shift+Tab`, `Escape` closes, restores trigger focus | Confirm button loading spinner | Prevents backdrop dismiss while destructive mutation runs | Full-width padded `16px` margins, scrollable interior (`max-h: calc(100dvh - 2rem)`) |
| **Navigation & Headers** (`Sidebar.tsx`, `TopNavigation.tsx`, `PageHeader.tsx`) | Layer-1 fixed left rail (`272px`/`80px`) + sticky top header (`72px`) + PageHeader | Nav item subtle highlight + `prefetchRoute` on hover/focus | `Skip to clinical workspace` first focusable item; clear item rings | Active cyan rail pill | Preserves title/subtitle cleanly when data refreshes | Sidebar transforms into slide-out drawer with backdrop scrim |
| **States** (`States.tsx`: Loading, Skeleton, Empty, Error, Toast) | Calm SVG ECG sweep (`LoadingState`), shimmer block (`SkeletonBlock`), icon halo (`EmptyState`), `role="alert"` (`ErrorState`) | Retry button hover | Alert/retry focusable immediately | Toast dismiss button `44px` mobile | Retains entered form data on API error | Single-column centered stack (`padding: 20px`) |
| **Biomarker Indicators** (`ReferenceRangeIndicator.tsx`) | `2px` bottom bar (`within` green, `borderline` amber, `critical` rose, `neutral` muted) + text caption | Title tooltip hint | Paired `aria-live="polite"` text description | Updates dynamically on blur/change | Neutral muted bar if empty | Caption wraps cleanly without clipping |

---

## 9. Motion Design Language (`motion/react`)

Anchored in root `<MotionConfig reducedMotion="user">` (`main.jsx`), Apple HIG `motion.md`, and GPU-composited (`transform`, `opacity`) execution:

| Motion Surface | Recommended Curve / Physics | Duration Budget | Constraints & Reduced-Motion Rule |
| :--- | :--- | :--- | :--- |
| **Page Transitions** (`PageTransition.tsx`) | Apple Ease `[0.22, 1, 0.36, 1]` (`opacity` + `y: 8px -> 0`) | `240ms` enter / `160ms` exit *(exit faster than enter)* | Cancellable via `AnimatePresence mode="wait"`; fades immediately under `reducedMotion="user"`. |
| **Sidebar / Segmented Thumb** | Spring (`stiffness: 420, damping: 32`) / CSS transform `220ms` | `200–260ms` | Uses `transform: translateX` for mobile drawer; collapses smoothly with zero text layout jitter. |
| **Cards & List Entrances** | Stagger delay capped (`Math.min(index * 0.04, 0.24)`) | `280–320ms` | Avoid animating >6 cards simultaneously; never delay table rows containing critical patient alerts. |
| **Hover & Button Press** | Hover `--ease-apple` (`180ms`), Press `--ease-press` (`90–150ms`) | `<= 150ms` press | Tactile `scale(0.97)` strictly inside `:active:not(:disabled)`; hover lift disabled on `@media (hover: none)`. |
| **Dialogs / Command Palette** | Spring (`type: 'spring', bounce: 0, duration: 0.28`) | `260–280ms` panel, `180ms` scrim | Immediate keyboard responsiveness (`inputRef.current.focus()` within `25ms`). |
| **ContributionChart Bars** | `[0.22, 1, 0.36, 1]` width/scale expansion | `450ms` (`delay <= 250ms`) | All exact numerical logit labels remain immediately readable even mid-animation. |
| **ProbabilityRing & Count-Up** | `animate(0, pct, { duration: 0.72, ease: [0.22, 1, 0.36, 1] })` | `720ms` | `prefersReduced` renders final `pct` synchronously without interpolation (`RiskIndicator.tsx:28-42`). |
| **Loading States & Ambient Grid** | Calm 1.8s–2.2s linear SVG dash / 22–26s ambient drift | Continuous subtle | **Zero** parallax/aurora animation under `@media (prefers-reduced-motion: reduce)`; no jarring bounce spinners. |

---

## 10. Accessibility & Clinical Trust Standards

1. **WCAG 2.1 AA Compliance**: All body/label/caption text `>= 4.5:1` (`--text-muted` fixed to `#8496AE` dark `6.20:1`, `#52627A` light `6.20:1`, `.np-btn-danger` upgraded to `#BE123C` + `#FFFFFF` `6.29:1`); UI borders, icons, and large numbers `>= 3:1`.
2. **Keyboard & Focus Discipline**: `.np-skip-link` first in tab order; global `:focus-visible` (`2px solid var(--accent-cyan)`, `outline-offset: 2px`); sticky bars never cover focused controls (`padding-bottom` clearance); strict `Tab` trapping inside modals/palettes; replace remaining `div[role="button"]` in `AdminDashboard.jsx` & `WorkflowCard.tsx` with semantic `<button>`.
3. **Screen Reader & Live Semantics**: All form inputs require explicit `<label htmlFor>`, unit labels, and `role="alert"` error messages; `StatusBadge`, `LoadingState`, and `ReferenceRangeIndicator` expose text equivalents alongside `aria-live="polite"` where dynamic; decorative icons (`aria-hidden="true"`) separated from icon-only button `aria-label`s.
4. **Touch & Mobile Accessibility**: Minimum `44x44px` hit target on coarse/mobile viewports (`<= 768px`), minimum `8px` spacing between adjacent controls, `16px` input text on mobile to prevent iOS focus zoom.
5. **Reduced Motion, Transparency & High Contrast**: Full media query support for `prefers-reduced-motion`, `prefers-reduced-transparency` (solid fill fallback), and `prefers-contrast: more` (stronger borders & `#CBD5E1`/`#334155` muted ink).
6. **Clinical Decision-Support Guardrails**:
   - Preserve disclaimer verbatim: *"Educational prototype only; not for medical decisions."* — CardioPredict never diagnoses or replaces clinician evaluation.
   - Reference ranges are labeled strictly as **informational reference anchors (`Ref info`)** and never block submission of genuine extreme physiological labs.
   - Distinguish probability percentage (`%`) cleanly from clinical certainty; label demographics (`age`, `sex`) as non-modifiable contextual factors (`biomarkerMetadata.js:12-13`).

---

## 11. Clinical Data Visualization Standards

- **Risk Probability Ring (`RiskIndicator.tsx`)**:
  - Encodes computed probability (`0–100%`) beside explicit `0.50` (`50%`) threshold radial tick mark.
  - Stratified tiers (`< 0.35` Low Risk `#10B981`, `0.35–0.4999` Moderate Attention `#F59E0B`, `>= 0.50` Elevated / Death Event Predicted `#FF2E54`/`#FF5C77`) paired with badge + plain-text prediction label + accessible `role="img" aria-label`.
- **Diverging Feature Contribution Chart (`ContributionChart.tsx`)**:
  - Center baseline `0.00` separates protective (`contribution < 0`, left bar `#10B981`/`#047857`) from risk-increasing (`contribution > 0`, right bar `#FF2E54`/`#BE123C`) factors.
  - Every bar row is a full keyboard `<button>` with `aria-label` announcing rank, value, direction, and exact `+0.xxx` log-odds magnitude, scrolling directly to the corresponding `FeatureExplanationCard`.
- **Log-Odds Mathematical Reconstruction (`LogitMathAccordion.tsx`)**:
  - Progressive disclosure accordion exposing the exact additive Logistic Regression identity returned by `/predict` (`models/lr_explainer.py`): `baseline_intercept + sum(contributions) == logit -> 1 / (1 + exp(-logit))`.
- **Biomarker Information & Historical Trends**:
  - Cohort means (`cohort_mean`) displayed only when actually returned by the backend model explainer; `ClinicalGuidePage` shows documented UCI cohort spans (`N = 299` heart failure cohort) alongside standard physiological anchors.
  - Historical prediction tables preserve exact server timestamps, `predicted_probability`, `model` identifier, and allow audit inspection without altering stored scores.
- **Model Performance Benchmarks (`ModelPerformancePage.jsx`)**:
  - All accuracy (`75.60%` LR vs `74.60%` ANN), precision, sensitivity, specificity, F1, and AUROC (`77.17%`) come strictly from `results/ann_tuning_summary.csv` and `results/ann_tuning_fold_results.csv` (`5-Fold Stratified Cross-Validation` — fix `AdminDashboard.jsx:685` mismatch saying `"10-fold CV"`).

---

## 12. Responsive Design Rules

Standardize fragmented CSS breakpoints onto **5 canonical responsive tiers** (+ `@container` queries inside workspace panels):

| Breakpoint | Target Context | Shell & Grid Adaptation | Form & Table Behavior |
| :--- | :--- | :--- | :--- |
| **`375px` (`<= 640px` Mobile)** | Compact smartphones | Fixed sidebar hidden (`translateX(-100%)`), hamburger drawer overlay (`z-sidebar: 70`), single-column layout (`gap: 16px`), `16px` horizontal gutter. | `assessment-grid-three` & `-two` collapse to `1fr`; `16px` input font; `44px` tap targets; sticky footer stacks progress above actions. |
| **`768px` (`641px–1023px` Tablet)** | Tablets & split view | Drawer sidebar or collapsible tablet rail; `2`-column metric/biomarker grid; touch hit targets remain `44px`. | `assessment-grid-three` collapses to `2` columns via `@container (max-width: 900px)`; horizontal table wrapper stays scrollable (`overflow-x: auto`). |
| **`1024px` (`1024px–1439px` Laptop)** | Clinical workstations | Persistent Sidebar (`272px` expanded / `80px` collapsible to maximize chart canvas), sticky `TopNavigation`. | `3`-column lab grids, `2`-column prediction results (`ProbabilityRing` + `ContributionChart`), `3`-column workflow cards. |
| **`1440px` (`1440px–1599px` Desktop)** | Standard widescreen monitor | Content container capped at `1440px`, generous breathing gutters (`32px`), full expanded sidebar. | Optimal `60–75` character prose measure on `FeatureExplanationCard` & `HeartHealthCounsellingPage`. |
| **`>= 1600px` Wide Desktop** | Large dual-panel monitors | Centered `1440px` max-width workspace (`margin: 0 auto`) so ultra-wide screens avoid unreadable edge-to-edge form stretches. | Preserves grid alignment without over-widening charts or text blocks. |

---

## 13. 21st.dev Component Research (Offline Skill-Grounded)

*(Offline notice verified in Stage 1: `@21st-dev/cli` is not installed locally and returned `ENOTCACHED` offline; analysis below uses the installed `21st-dev/skill` methodology without fabricating unretrieved remote code or adding packages.)*

| Pattern Concept | Clinical Purpose in CardioPredict | Existing Primitive Match | Complexity & Recommendation | Accessibility / Integration Notes |
| :--- | :--- | :--- | :--- | :--- |
| **App Shell & Collapsible Glass Sidebar** | Persistent clinical navigation rail with mobile drawer & skip link | **Already covered:** `AppShell.tsx`, `Sidebar.tsx`, `TopNavigation.tsx` | **Low** (refine tokens & Layer-1 contrast in place) | Keep `<aside aria-label>` + skip-to-main link + Escape drawer close. |
| **Cmd+K Command Menu / Search Modal** | Instant physician jump across 6 workspaces, 11 biomarkers, & own patient IDs | **Already covered:** `CommandPalette.tsx` | **Low** (keep lazy-loaded chunk; enforce modal focus trap parity) | Ensure arrow-key highlight tracks visible scroll & restores focus on Escape. |
| **Floating Sticky Action Bar** | Keep biomarker completion count (`X / 11`) & Submit CTA reachable on long forms | **Already covered:** `AssessmentStickyFooter.tsx` | **Low** (keep Layer-1 frost + mobile stacking rules) | Do **not** disable Submit prior to validation (`ui-ux-pro-max` §8 Rule: validate on click). |
| **Interactive KPI / Bento Stat Cards** | Physician dashboard summary telemetry & admin metrics | **Already covered:** `MetricCard.tsx`, `WorkflowCard.tsx` | **Low** (remove Layer-2 blur; convert `WorkflowCard` div to `<button>`) | Enforce `.np-tabular` and `<= 4` concise text rows per card. |
| **Segmented Tactile Radio Pill** | Rapid binary comorbidity/sex entry (`No (0)` / `Yes (1)`) | **Already covered:** `SegmentedClinicalToggle.tsx` | **Already optimal** (`motion.span layoutId` + arrow keys) | Verify `aria-checked` + visible `:focus-visible` outline around selected pill. |
| **Accessible Diverging Bar + Ring Gauge** | Patient-specific Logistic Regression explainability | **Already covered:** `RiskIndicator.tsx`, `ContributionChart.tsx` | **Medium** (align colors with light/dark semantic tokens) | Preserve `0.50` tick mark, keyboard row buttons, and full `aria-label` descriptions. |
| **Modals / Confirmation Dialogs** | Delete confirmation, profile photo, admin verification inspect | **Already covered:** `ConfirmDialog.tsx` (`ModalDialog`) | **Low** (unify `AdminDashboard` z-index to `--z-modal: 90`) | Guarantee `role="alertdialog"` on destructive deletions, full Tab wrap, Escape close. |

---

## 14. Existing CSS & Components to Reuse

- **CSS Utility & Layout System (`frontend/src/styles/neural-pulse.css`)**: `.np-shell`, `.np-sidebar`, `.np-top-header`, `.np-page-header`, `.np-surface`, `.np-surface-glass`, `.np-surface-content`, `.np-surface-elevated`, `.np-tabular`, `.np-skip-link`, `.np-btn-*`, `.np-status-badge`, `.np-badge-*`, `.np-field*`, `.np-input`, `.np-select`, `.np-seg-toggle`, `.np-sticky-footer`, `.np-table-wrap`, `.np-table`, `.np-modal-*`, `.np-cmd-*`, `.pr-*`.
- **Typed UI Barrel (`frontend/src/components/ui/index.ts` / `index.js`)**: All `23` `.tsx` components (`AmbientBackground`, `AppShell`, `AssessmentStickyFooter`, `Buttons`, `ClinicalInput`, `ClinicalTooltip`, `CommandPalette`, `ModalDialog`, `ModalCloseButton`, `ContributionChart`, `FeatureExplanationCard`, `GlassCard`, `LogitMathAccordion`, `MetricCard`, `PageHeader`, `PageTransition`, `ReferenceRangeIndicator`, `RiskIndicator`, `SegmentedClinicalToggle`, `Sidebar`, `States`, `StatusBadge`, `TopNavigation`, `WorkflowCard`).
- **Domain Widgets (`frontend/src/components/`) & Services**: `DoctorAvatar.jsx`, `DoctorProfilePhotoModal.jsx`, `MedicalAiVisualizer.jsx`, `OtpWaitingVisualizer.jsx`, `PatientSupportCard.jsx`, `ThemeToggle.jsx`, `ThemeContext.jsx`, `biomarkerMetadata.js`, `featureExplanations.js`, `supportiveGuidance.js`, `swrCache.js`, `prefetch.js`.

---

## 15. Prioritized Issues to Resolve in Later Implementation Stages

1. **[Critical — Accessibility / Semantics]** Convert the `4` `<div role="button" tabIndex={0}>` shortcut cards in `frontend/src/AdminDashboard.jsx` (`L602, L624, L650, L671`) and clickable `<motion.div role="button">` in `WorkflowCard.tsx` (`L43–62`) into semantic `<button type="button">` controls with Lucide icons.
2. **[Critical — WCAG AA Contrast]**
   - Update `:root --text-muted` in `neural-pulse.css` (`L32`) directly to `#8496AE` (`6.20:1`) so non-`.dark`-prefixed elements never fall back to `#64748B` (`3.93:1`).
   - Darken `.np-btn-danger` background fill from `#FF2E54` (`3.64:1` with white text) to `#BE123C` / `#B91C1C` (`6.29:1` with `#FFFFFF`), and fix `AdminDashboard.jsx:637` badge (`#fff` on `#FF5C77`, `3.05:1`) to `#BE123C` fill (`6.29:1`) or `#04070D` text (`6.77:1`).
3. **[High — Liquid Glass Layer Separation]** Remove `backdrop-filter: blur(...)` from Layer-2 content classes in `neural-pulse.css` (`.np-page-header`, `.np-hero-card`, `.np-metric-card`, `.np-workflow-card`, `.assessment-intro-card`, `.assessment-form-card`, `.pr-empty-card`) and switch `GlassCard.tsx`'s default `variant` from `'glass'` to `'content'`.
4. **[High — Theme & Token Unification]** Migrate `AuthPages.css` (`90` raw hex colors, `0` vars) and `AdminDashboard.css` (`27` `--admin-*` aliases, `51` raw hexes, `z-index: 999`) onto canonical Neural Pulse `--bg-*`, `--surface-*`, `--text-*`, and `--z-*` tokens.
5. **[Medium — Mobile Input & Breakpoint Consolidation]** Raise `.np-input` / `.np-select` on `@media (max-width: 768px), (pointer: coarse)` to `min-height: 44px` and `font-size: 16px`, consolidate duplicate `@media (max-width: 600px)` / `(max-width: 780px)` blocks into the 5 canonical responsive tiers, and reconcile `AdminDashboard.jsx:685` copy (`"5-Fold Stratified Cross-Validation"` matching `ModelPerformancePage.jsx`).
