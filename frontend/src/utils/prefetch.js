/**
 * prefetch.js
 * ===========
 * Safe, deduplicated lazy chunk loaders & hover prefetcher for secondary routes.
 * Prevents duplicate network requests when hovering navigation items.
 */

const _prefetched = new Set()

export const lazyLoaders = {
  prediction: () => import('../DoctorDashboard.jsx'),
  'prediction-results': () => import('../pages/PredictionResultsPage.jsx'),
  assessments: () => import('../pages/PatientAssessmentsPage.jsx'),
  history: () => import('../pages/PredictionHistoryPage.jsx'),
  parameters: () => import('../pages/ClinicalGuidePage.jsx'),
  counselling: () => import('../pages/HeartHealthCounsellingPage.jsx'),
  register: () => import('../DoctorRegister.jsx'),
  otp: () => import('../DoctorOtpVerification.jsx'),
  admin: () => import('../AdminDashboard.jsx'),
}

export function prefetchRoute(routeId) {
  if (!routeId || _prefetched.has(routeId)) return
  const loader = lazyLoaders[routeId]
  if (typeof loader !== 'function') return
  _prefetched.add(routeId)
  loader().catch(() => {
    _prefetched.delete(routeId)
  })
}
