# PHASE 16 — RESPONSIVE LAYOUT & ACCESSIBILITY AUDIT

## 1. Viewport Architecture Coverage (`1440px` to `360px`)

Implemented via CSS Grid, Container Queries (`@container`), CSS Subgrid (`@supports (grid-template-rows: subgrid)`), fluid clamps, and breakpoint media queries in [neural-pulse.css](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/styles/neural-pulse.css):

| Viewport Width | Target Device Profile | Layout & Navigation Behavior | Verified Mechanisms |
| --- | --- | --- | --- |
| **`1440px`** | Wide Clinical Workstation | `272px` persistent translucent glass sidebar (`calc(100% - 272px)` main area, `max-width: 1320px` portal grid), 4-column KPI strip, 3-column workflow cards (`subgrid`), 3-column form biomarker grids, 2-column explanation cards | Default desktop grid + `@supports (grid-template-rows: subgrid)` |
| **`1280px`** | Standard Clinical Monitor / Laptop | Sticky top header shows full title, subtitle, `⌘K Quick Search`, `+ New Prediction`, theme switch, and profile pill; Activity chart + Risk distribution split cleanly (`1.35fr 1fr`) | `@container`, fluid `clamp()` paddings/typography |
| **`1024px`** | Compact Laptop / Collapsible Sidebar | Collapsing sidebar (`272px -> 80px`) preserves full container responsiveness via `@container (max-width: 960px)`, `@container (max-width: 920px)`, `@container (max-width: 900px)` adapting KPIs (2-col), Analytics split (1-col), Workflow cards (2-col), and 3-col form groups (2-col) without relying solely on window width | Container queries on `.np-page-shell`, `.patient-assessment-shell`, `.pr-page-container` |
| **`768px`** | Tablet Portrait | Sidebar smoothly transitions off-canvas behind touch drawer trigger (`@media (max-width: 960px)`); diverging feature chart switches from 3-column row layout to stacked track + label layout (`@media (max-width: 780px)`); main result hero centers gauge above details (`@container (max-width: 780px)`) | `@media (max-width: 960px)`, `@media (max-width: 780px)`, `@container (max-width: 780px)` |
| **`390px`** | Modern Smartphone | Header hides secondary subtitle, full name text beside avatar, CTA text label, and `Quick Search` text (`@media (max-width: 720px)`, `@media (max-width: 640px)`) leaving crisp icon + `⌘K` affordances; 1-column form & KPI stacking (`@container (max-width: 600px)`, `@container (max-width: 520px)`); compact sticky assessment footer spans cleanly (`@media (max-width: 600px)`) with `safe-area-inset-bottom` clearance | `@media (max-width: 640px)`, `@media (max-width: 600px)`, `@container (max-width: 520px)`, `100dvh` |
| **`360px`** | Compact Smartphone | Legend tiles collapse into 1 column (`@media (max-width: 500px)`), sticky footer stacks reset/submit controls horizontally/full-flex without clipping inputs (`np-form-sticky-spacer`), tables remain cleanly contained inside `.np-table-wrap` (`overflow-x: auto`) | `@media (max-width: 500px)`, `min-width: 0` grid tracks |

---

## 2. Accessibility & Motion Safety Compliance

- **`prefers-reduced-motion: reduce`:** Disables aurora motion, ECG wave/hero beam keyframes (`display: none` on `.np-hero-ecg-sweep`), card highlight pulse, skeleton shimmers, and shortens interactive transitions to `0.01ms` (`MotionConfig reducedMotion="user"` also suppresses Spring/Scale entrance motion in JSX, and scroll-to-card switches `scrollIntoView` behavior to `'auto'`).
- **`prefers-reduced-transparency: reduce`:** Removes heavy backdrop blur on chrome Chrome/sidebar/sticky footer/palette dialog and raises card fill opacity to `--bg-secondary`.
- **`prefers-contrast: more`:** Tightens `--border-subtle` and `--border-glow` border contrast in both dark Obsidian and light Apple Frost modes.
- **Keyboard Operability:** Global `Cmd/Ctrl + K` shortcut, trapped focus inside `CommandPalette`, Arrow key list cycling, `Escape` dismissal on modals/menus/palette, `:focus-visible` outline rings across all inputs/toggles/chart buttons, and ARIA roles (`radiogroup`, `radio`, `tooltip`, `dialog`, `listbox`, `option`, `alert`, `status`).

---

## 3. Audit Disclosure

Due to Windows sandbox restrictions preventing headless Edge execution (`msedge.exe --headless=new` timeout), responsive CSS rules, container queries, `100dvh`/`safe-area-inset` directives, and DOM hierarchies were verified via automated static CSS inspection and Vite Node SSR; visual pixel inspection on physical mobile/desktop viewports can be verified by launching Vite on localhost outside the sandbox.
