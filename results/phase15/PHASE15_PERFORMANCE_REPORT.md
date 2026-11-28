# PHASE 15 — FRONTEND PERFORMANCE & BUNDLE REPORT

**Build Tool:** Vite `6.4.4` (`npm.cmd run build`)  
**Total Modules Transformed:** `2,639` (`built in 15.33s`)

---

## 1. Production Bundle Size Comparison (Phase 14 Baseline vs Phase 15)

| Asset Metric | Phase 14 Baseline | Phase 15 After Transformation | Change |
| --- | --- | --- | --- |
| **Main JS Entry Chunk** | `516,267 B` (`516.27 kB`) | `382,890 B` (`382.89 kB` \| gzip `122.52 kB`) | **-133,377 B (-25.8%)** |
| **Main CSS Entry Chunk** | `234,366 B` (`234.37 kB`) | `94,113 B` (`94.11 kB` \| gzip `17.84 kB`) | **-140,253 B (-59.8%)** |
| **Admin CSS Chunk** | Bundled into main entry CSS | `17,431 B` (`17.43 kB` \| gzip `3.72 kB`) | Split out of initial load |

Despite adding `motion/react` (`^14.14.0`) and `lucide-react` (`^1.81.0`), replacing the legacy 11,395-line inline stylesheet and splitting routes pushed the initial critical download far below baseline.

---

## 2. Lazy Code-Split Chunks (`React.lazy` + `Suspense`)

Verified in [frontend/dist/assets/](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/dist/assets):

| Lazy Chunk | Size (Raw) | Gzip Size |
| --- | --- | --- |
| `AdminDashboard-*.js` | `64.91 kB` (`64,912 B` approx) | `11.31 kB` |
| `PredictionResultsPage-*.js` | `42.85 kB` | `14.06 kB` |
| `DoctorRegister-*.js` | `33.44 kB` | `8.09 kB` |
| `HeartHealthCounsellingPage-*.js` | `24.36 kB` | `9.34 kB` |
| `DoctorDashboard-*.js` | `21.01 kB` | `6.82 kB` |
| `PatientSupportCard-*.js` | `19.56 kB` | `6.68 kB` |
| `PatientAssessmentsPage-*.js` | `19.29 kB` | `5.88 kB` |
| `DoctorOtpVerification-*.js` | `17.90 kB` | `5.55 kB` |
| `ClinicalGuidePage-*.js` | `16.32 kB` | `5.38 kB` |
| `PredictionHistoryPage-*.js` | `13.54 kB` | `4.35 kB` |
| `DoctorProfilePhotoModal-*.js` | `6.25 kB` | `2.70 kB` |

Heavy WebGL / particle dependencies (`gsap`, `three`, `@react-three`, `tsparticles`) were intentionally excluded.

---

## 3. Caching, Prefetching & Runtime Ergonomics

- **Doctor-Scoped SWR Client Cache** ([frontend/src/utils/swrCache.js](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/utils/swrCache.js)):
  - Caches non-mutation reads (`DashboardHome` summary/history analytics, `PatientAssessmentsPage`, `PredictionHistoryPage`) with `25s` fresh TTL and `5m` stale TTL.
  - Keys are prefixed by clinician identity (`np_swr:<scope>:<resource>` via `getDoctorCacheScope`), preventing cross-account data bleed.
  - Strictly bypassed for `/predict` inference and OTP endpoints, invalidated immediately after prediction/assessment mutations (`invalidateSwrResource`), and wiped cleanly on sign-out or session expiry (`clearAllSwrCache`).
- **Deduplicated Hover Route Prefetcher** ([frontend/src/utils/prefetch.js](file:///c:/Users/DELL/OneDrive/Desktop/Heart%20Failure%20Mortality%20Risk%20Predictor/frontend/src/utils/prefetch.js)):
  - `prefetchRoute(routeId)` warms lazy JS chunks once per navigation target when hovering sidebar items or dashboard CTA buttons.
- **Zero React State Churn on Cursor Spotlight**:
  - `GlassCard` and `WorkflowCard` mutate CSS variables `--spot-x` and `--spot-y` directly via DOM `ref` handlers instead of `setState`.

