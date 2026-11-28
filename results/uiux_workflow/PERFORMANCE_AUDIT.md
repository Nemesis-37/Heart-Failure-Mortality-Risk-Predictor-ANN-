# STAGE 7B — Frontend Performance & Bundle Audit

**Project:** CardioPredict — Neural Pulse Clinical Intelligence Platform  
**Build Tool:** Vite `v6.4.4` (`vite build`)  

---

## 1. Production Bundle Measurements (`frontend/dist/assets`)

| Asset Chunk | Size (Bytes) | Role & Optimization |
| :--- | :---: | :--- |
| `index-2QVcKjDU.js` | `393,704 B` (`393.70 kB`) | Lean shell + runtime (`< 450 kB` target; ~125.5 kB gzipped) |
| `index-QPTNpfz_.css` | `110,368 B` (`110.37 kB`) | Unified Neural Pulse design system CSS (`< 120 kB` target; ~20.9 kB gzipped) |
| `AdminDashboard-DtHQHqyc.js` + `.css` | `65,781 B` + `17,551 B` | Lazy-loaded only on admin login (`React.lazy`) |
| `PredictionResultsPage-C2x8Bxg8.js` | `59,169 B` | Lazy-loaded prediction inspection route |
| `DoctorRegister-BWvMWZ2O.js` | `33,740 B` | Lazy-loaded registration workflow |
| `HeartHealthCounsellingPage-C58OgnGe.js` | `23,926 B` | Lazy-loaded patient counselling checklist |
| `DoctorDashboard-lxwaAqs-.js` | `23,870 B` | Lazy-loaded 11-biomarker clinical form |
| `PatientSupportCard-C0ENP-M9.js` | `19,568 B` | Split patient education sub-card |
| `PatientAssessmentsPage-DB6XSvF2.js` | `19,344 B` | Lazy-loaded patient records directory |
| `DoctorOtpVerification-B8Aog5x9.js` | `18,212 B` | Lazy-loaded 6-digit email OTP screen |
| `ClinicalGuidePage-C2Csz3tO.js` | `16,279 B` | Lazy-loaded Biomarker Guide (`11` variables) |
| `PredictionHistoryPage-Dpry69VA.js` | `13,589 B` | Lazy-loaded audit log route |
| `CommandPalette-DDRkk_OX.js` | `6,430 B` | Lazy-loaded on demand (`⌘K` / `Ctrl+K` or header trigger) |
| `DoctorProfilePhotoModal-C4MhJBj3.js` | `6,116 B` | Lazy-loaded only when profile photo modal opens |

---

## 2. Runtime Performance Practices Verified

1. **Zero Heavy WebGL / Chart Libraries**: No `gsap`, `three`, `@react-three/fiber`, `tsparticles`, or heavyweight charting frameworks installed (`package.json` verified via `test_phase15_frontend.py`). SVG rings, diverging log-odds bars, and CSS keyframes run natively with minimal bundle weight.
2. **Two-Layer Liquid Glass Restraint (`liquid-glass.md`)**: `GlassCard` provides `.np-surface-content` (crisp semi-opaque card layer without costly `backdrop-filter` blur-on-blur composition over scrolling rows) while reserving `backdrop-filter: blur(24px)` cleanly for floating functional navigation chrome (`Sidebar`, `TopNavigation`, `AssessmentStickyFooter`, `CommandPalette`, `ModalDialog`).
3. **Zero Pointer-Move React Re-renders**: Spotlight coordinates (`--spot-x`, `--spot-y`) inside `GlassCard.tsx` and `WorkflowCard.tsx` mutate DOM CSS custom properties directly via `ref`.
4. **Doctor-Scoped SWR Caching & Route Prefetching**: `swrCache.js` isolates cached dashboard/history fetches per doctor scope and purges on logout (`NODE_SWR_OK`), while hover/focus prefetching (`prefetch.js`) warms lazy route chunks smoothly before click.
5. **Motion Budget (`MotionConfig reducedMotion="user"`)**: All animations strictly target GPU `transform`/`opacity` or controlled `animate()` values without continuous `requestAnimationFrame` idle loops.
