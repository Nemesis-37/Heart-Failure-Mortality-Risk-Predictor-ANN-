# STAGE 5 — Four-Level Motion Architecture & Craft Audit

**Library:** `motion` `^14.14.0` (`motion/react`), wrapped globally in `<MotionConfig reducedMotion="user">` at [main.jsx](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/main.jsx).  
**Easing Curves:** Apple critically damped quintic-out `--ease-apple: cubic-bezier(0.22, 1, 0.36, 1)` and crisp tactile press `--ease-press: cubic-bezier(0.4, 0, 0.2, 1)`.

---

## 1. Strict 4-Level Motion Allocation

| Level | Mechanism | Used For | Examples |
| :---: | :--- | :--- | :--- |
| **Level 1** | Pure CSS Transitions (`90ms–220ms`) | Immediate micro-feedback on hover, focus rings, button press (`scale(0.97)`), sidebar width | `.np-btn:active`, `.np-nav-item`, `.np-ref-indicator-bar`, `.np-skip-link` |
| **Level 2** | Pure CSS Keyframes | Ambient atmospheric motion & non-blocking indeterminate feedback (zero React state loop) | `.np-aurora-cyan`, `.np-aurora-violet`, `.np-hero-ecg-sweep`, `.np-ecg-loader-path`, `.np-skeleton-block`, `.np-btn-spinner` |
| **Level 3** | `motion/react` Physics & Choreography | Spatial orientation, shared-element continuity, mount/unmount height coordination, numeric telemetry count-up | `Sidebar` active nav pill (`layoutId`), `SegmentedClinicalToggle` thumb (`layoutId`), `PageTransition`, `ModalDialog` & `CommandPalette` (`AnimatePresence` springs), `LogitMathAccordion` height reveal, `ContributionChart` bar width reveal, `RiskIndicator` count-up |
| **Level 4** | Excluded Heavy Overhead | GSAP, Three.js / WebGL, tsparticles, 3D card tilt matrices | Explicitly excluded — `0` heavy runtimes installed |

---

## 2. Accessibility & Interruptibility Guarantees

1. **System Motion Preference**: `<MotionConfig reducedMotion="user">` suppresses spring transforms in `motion/react`, `RiskIndicator.tsx` short-circuits `animate()` cleanly under `window.matchMedia('(prefers-reduced-motion: reduce)').matches`, and `neural-pulse.css` disables all CSS animations + collapses transition durations to `0.01ms`.
2. **Interruptible & Non-Blocking**: Navigation transitions (`240ms`), segmented control springs (`stiffness: 420, damping: 32`), and modals do not block user pointer clicks or keyboard input while mid-flight (`PageTransition`, `SegmentedClinicalToggle`).
3. **Zero Main-Thread Pointer Jank**: Card spotlights (`GlassCard`, `WorkflowCard`) update CSS custom properties `--spot-x` and `--spot-y` directly via `cardRef.current.style.setProperty`, triggering zero React re-renders.
