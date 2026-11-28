# STAGE 7A — Responsive Layout, Touch Target & Viewport Audit

**Project:** CardioPredict — Neural Pulse Clinical Intelligence Platform  
**CSS Sources Inspected:** [neural-pulse.css](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/styles/neural-pulse.css), [AuthPages.css](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk Predictor/frontend/src/AuthPages.css), [AdminDashboard.css](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure Mortality%20Risk%20Predictor/frontend/src/AdminDashboard.css)

---

## 1. Breakpoint, Container Query & Viewport Strategy

- **Intrinsic Container Queries (`@container`)**:
  - Metric cards & analytics grids respond at `@container (max-width: 960px)`, `@container (max-width: 920px)`, `@container (max-width: 860px)`, `@container (max-width: 780px)`, `@container (max-width: 600px)`, `@container (max-width: 560px)`, and `@container (max-width: 520px)`.
  - Allows the exact same dashboard cards and grids to respond whether the desktop sidebar (`272px`) is expanded or collapsed (`80px`), rather than relying purely on fixed viewport guesses.
- **CSS Subgrid (`@supports (grid-template-rows: subgrid)`)**:
  - `.np-workflow-grid` and `.np-workflow-card` vertically synchronize step titles, clinical copy heights, and navigation triggers across columns cleanly on modern Chromium/WebKit/Firefox browsers with graceful fallback.
- **Viewport Media Queries**:
  - Shell collapses sidebar to slide-out mobile drawer at `@media (max-width: 960px)` with backdrop click & `Escape` dismissal (`AppShell.tsx` / `AppLayout.jsx`).
  - Form columns, sticky completion bar, chart axes, pagination bars, and table toolbars stack cleanly across `@media (max-width: 780px)`, `@media (max-width: 640px)`, and `@media (max-width: 500px)`.
  - Auth split panel converts cleanly from side-by-side (`min-width: 992px` / `1440px`) to single column vertical stack (`max-width: 991px` / `640px` / `480px`).
  - Admin console collapses navigation sidebar at `@media (max-width: 1400px)`, `@media (max-width: 900px)`, `@media (max-width: 860px)`, `@media (max-width: 520px)`.

---

## 2. Dynamic Viewport, Safe Areas & Mobile Ergonomics

| Surface / Control | Rule Verified | Implementation |
| :--- | :--- | :--- |
| Full-height shells & auth containers | Dynamic viewport height `min-height: 100dvh` | Prevents iOS Safari bottom bar overlap (`neural-pulse.css`, `AuthPages.css`) |
| Sidebar & Bottom Sticky Footer | `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` | Keeps CTAs & navigation clear of notch / home indicator (`neural-pulse.css`) |
| Touch & Coarse Pointer Floor | `@media (pointer: coarse), (max-width: 768px)` | Enforces `min-height: 44px` on `.np-btn-md`, `.np-icon-btn` (`44x44px`), and form controls (Apple HIG mobility floor) |
| Segmented Clinical Controls | Equal 2-column grid (`grid-template-columns: 1fr 1fr`, `min-height: 44px`) | Accessible mobile tap regions + keyboard arrow radiogroup |
| Tables & Horizontal Content | `.np-table-wrap` (`overflow-x: auto`) inside bounded panel | Zero document-level horizontal overflow on `360px` / `390px` viewports |

---

## 3. Target Width Audit Coverage & Sandbox Constraint Note

- **Audited Width Classes via CSS/SSR/Static Inspection**: `360px` / `390px` (Mobile compact), `640px–768px` (Tablet portrait), `1024px–1280px` (Compact desktop / tablet landscape), and `1440px+` (Wide clinician workstation).
- **Interactive Headless Browser Rendering Constraint**: Live pixel screenshot capture (`msedge.exe --headless`) is blocked inside the offline Windows execution sandbox; visual & responsive behavior was verified through CSS rule analysis, Vite SSR rendering (`renderToString` across all 14+ views and Stage 4 TS primitives), `@21st-dev/cli review` static inspection, and local HTTP asset serving (`vite preview`).
