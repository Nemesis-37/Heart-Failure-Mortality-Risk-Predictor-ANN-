# PHASE 15 — COMPONENTS & NEURAL PULSE DESIGN SYSTEM

**Stylesheet Architecture:** [frontend/src/index.css](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/index.css) -> `@import "tailwindcss";` + [frontend/src/styles/neural-pulse.css](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/styles/neural-pulse.css)  
**Motion & Icon Libraries:** `motion` (`^14.14.0`, via `motion/react`) + `lucide-react` (`^1.81.0`)

---

## 1. Core Design Tokens (`:root` Obsidian & `html:not(.dark)` Apple Clinical Frost)

### Canvas & Surface Hierarchy (60% Deep Canvas / 30% Glass Surfaces / 10% Accents & Risk Semantics)
- `--bg-void`: `#04070D` (Light: `#F2F6FC`)
- `--bg-primary`: `#070D18` (Light: `#F8FAFD`)
- `--bg-secondary`: `#0B1220` (Light: `#FFFFFF`)
- `--surface-glass`: `rgba(15, 23, 42, 0.65)` (Light: `rgba(255, 255, 255, 0.84)`)
- `--surface-elevated`: `rgba(22, 33, 55, 0.80)` (Light: `rgba(255, 255, 255, 0.96)`)
- `--surface-hover`: `rgba(30, 45, 68, 0.85)` (Light: `rgba(241, 245, 249, 0.95)`)
- `--border-glow`: `rgba(0, 240, 255, 0.18)` (Light: `rgba(0, 114, 255, 0.26)`)
- `--border-subtle`: `rgba(148, 163, 184, 0.12)` (Light: `rgba(15, 23, 42, 0.09)`)

### Brand & Clinical Semantic Palette
- `--accent-cyan`: `#00F0FF` (Light: `#0284C7`)
- `--accent-blue`: `#0072FF`
- `--accent-violet`: `#8B5CF6` (Light: `#7C3AED`)
- `--text-primary`: `#F8FAFC`
- `--text-secondary`: `#94A3B8`
- `--text-muted`: `#64748B`
- `--risk-low`: `#10B981`
- `--risk-moderate`: `#F59E0B`
- `--risk-high`: `#FF2E54`

---

## 2. Reusable UI Primitive Library (`frontend/src/components/ui/`)

All primitives are exported from [frontend/src/components/ui/index.js](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/index.js):

1. **[AmbientBackground.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/AmbientBackground.jsx)**: Masked coordinate dot grid + restrained cyan/violet ambient orbs using CSS transforms only, disabled automatically under `prefers-reduced-motion`.
2. **[GlassCard.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/GlassCard.jsx)**: Supports `variant` (`'glass' | 'elevated' | 'subtle'`), `hoverable`, and DOM-ref `spotlight` updating `--spot-x` / `--spot-y` without triggering React state re-renders.
3. **[Buttons.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/Buttons.jsx)**: `PrimaryButton`, `SecondaryButton`, `DangerButton`, `IconButton` with sizes (`sm | md | lg`), loading spinner (`aria-busy`), hairline highlights, and immediate pointer press response (`transform: scale(0.97)` on `:active`).
4. **[StatusBadge.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/StatusBadge.jsx)**: Semantic chips (`low | moderate | high | cyan | violet | blue | neutral`) with optional quiet status dot.
5. **[MetricCard.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/MetricCard.jsx)**: Staggered entrance card enforcing `.np-tabular` (`font-variant-numeric: tabular-nums`), top-edge accent hairline, and `SkeletonBlock` loading fallback.
6. **[WorkflowCard.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/WorkflowCard.jsx)**: Subgrid-aligned numbered clinical step card with DOM-ref cursor spotlight and keyboard (`Enter`/`Space`) support.
7. **[ClinicalTooltip.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/ClinicalTooltip.jsx)**: Hover + keyboard focus tooltip (`role="tooltip"` + `aria-describedby`).
8. **[ClinicalInput.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/ClinicalInput.jsx)**: Uniform 11-parameter field wrapper aligning label, tooltip, tabular clinical unit, required/optional indicator, and inline `role="alert"` error messaging.
9. **[PageHeader.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/PageHeader.jsx)**: Unified section header banner for every portal screen.
10. **[PageTransition.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/PageTransition.jsx)**: Crisp route cross-dissolve + vertical shift (`y: 8 -> 0`, `240ms`, Apple quintic ease).
11. **[RiskIndicator.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/RiskIndicator.jsx)**: `216px` SVG circular probability gauge with Motion numerical count-up (`animate(0, pct, { duration: 0.72 })`, disabled when `prefers-reduced-motion`), `0.50` threshold marker tick, and SSR-safe direct rendering.
12. **[ContributionChart.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/ContributionChart.jsx)**: Diverging log-odds horizontal bar visualization clearly distinguishing upward (`--risk-high`) vs downward (`--risk-low`) feature contributions.
13. **[ConfirmDialog.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/ConfirmDialog.jsx)**: `ModalDialog` & `ModalCloseButton` implementing backdrop blur, `type: 'spring', bounce: 0, duration: 0.28`, `Escape` dismissal, body scroll lock, focus entry, and focus restoration on close.
14. **[States.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/components/ui/States.jsx)**: `LoadingState` (calm SVG ECG wave trace), `SkeletonBlock`, `EmptyState`, `ErrorState`, `NotificationToast`.

---

## 3. Modern CSS Platform Features Used

- **Container Queries (`@container`)**: Responsive card/metric/form grids adapt cleanly at container breakpoints (`max-width: 960px`, `920px`, `900px`, `860px`, `820px`, `780px`, `760px`, `600px`, `560px`, `520px`) inside collapsible sidebar layouts.
- **CSS Subgrid (`@supports (grid-template-rows: subgrid)`)**: Aligns titles, descriptions, and action footers across all 6 workflow cards on `DashboardHome`.
- **Dynamic Mobile Viewports & Safe Areas**: `100dvh` paired with `env(safe-area-inset-*)` padding.
- **Accessibility Preferences**: `@media (prefers-reduced-motion: reduce)`, `@media (prefers-reduced-transparency: reduce)`, and `@media (prefers-contrast: more)`.
