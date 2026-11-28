import React, { useCallback, useEffect, useState, lazy, Suspense } from 'react'
import { AnimatePresence } from 'motion/react'
import UnifiedLogin from './UnifiedLogin.jsx'
import AppLayout from './layouts/AppLayout.jsx'
import DashboardHome from './pages/DashboardHome.jsx'
import { apiUrl, authorizedFetch } from './apiConfig.js'
import { LoadingState, PageTransition, PrimaryButton } from './components/ui/index.js'
import { clearClinicalLocalCaches } from './services/assessmentStore.js'
import { clearAllSwrCache } from './utils/swrCache.js'

// Code-split secondary routes and heavy analytics/auth flows for lean initial bundle
const DoctorRegister = lazy(() => import('./DoctorRegister.jsx'))
const DoctorOtpVerification = lazy(() => import('./DoctorOtpVerification.jsx'))
const AdminDashboard = lazy(() => import('./AdminDashboard.jsx'))
const DoctorDashboard = lazy(() => import('./DoctorDashboard.jsx'))
const PredictionResultsPage = lazy(() => import('./pages/PredictionResultsPage.jsx'))
const PatientAssessmentsPage = lazy(() => import('./pages/PatientAssessmentsPage.jsx'))
const ClinicalGuidePage = lazy(() => import('./pages/ClinicalGuidePage.jsx'))
const PredictionHistoryPage = lazy(() => import('./pages/PredictionHistoryPage.jsx'))
const HeartHealthCounsellingPage = lazy(() => import('./pages/HeartHealthCounsellingPage.jsx'))

const DOCTOR_AUTH_KEY = 'hf_predictor_doctor_auth_v1'

class PageErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error.' }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Clinical portal rendering error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg-void, #04070D)',
            color: 'var(--text-primary, #F8FAFC)',
            padding: '2rem',
          }}
        >
          <div
            className="np-surface np-surface-elevated"
            style={{
              maxWidth: '460px',
              width: '100%',
              borderColor: 'var(--risk-high-border, rgba(255,46,84,0.35))',
              padding: '2rem',
              textAlign: 'center',
            }}
          >
            <h2 style={{ margin: '0 0 0.65rem', fontSize: '1.25rem', color: 'var(--risk-high, #FF2E54)' }}>
              Display Recovery Required
            </h2>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary, #94A3B8)', lineHeight: 1.5 }}>
              {this.state.errorMessage}
            </p>
            <PrimaryButton
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' })
                if (this.props.onReset) this.props.onReset()
              }}
            >
              Return to Safe View
            </PrimaryButton>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function RouteFallback() {
  return (
    <div style={{ maxWidth: '720px', margin: '3rem auto' }}>
      <LoadingState
        title="Loading Clinical Workspace Module"
        description="Preparing interface components..."
      />
    </div>
  )
}

export default function App() {
  const [doctorUser, setDoctorUser] = useState(() => {
    try {
      const stored = localStorage.getItem(DOCTOR_AUTH_KEY) || sessionStorage.getItem(DOCTOR_AUTH_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        const localSavedPhoto =
          localStorage.getItem('cardiopredict_doctor_profile_photo') ||
          localStorage.getItem('cardiopredict_doctor_profile_photo_base64') ||
          (parsed?.email ? localStorage.getItem(`cardiopredict_photo_${parsed.email}`) : null)
        if (localSavedPhoto) {
          parsed.profilePhotoUrl = parsed.profilePhotoUrl || localSavedPhoto
          parsed.profile_photo_url = parsed.profile_photo_url || localSavedPhoto
        }
        return parsed
      }
    } catch {
      // Ignore storage parse errors
    }
    return null
  })

  const [activePage, setActivePage] = useState('dashboard')
  const [selectedRecordForPrediction, setSelectedRecordForPrediction] = useState(null)
  const [predictionDraft, setPredictionDraft] = useState(null)
  const [predictionResultState, setPredictionResultState] = useState(null)
  const [recordsCrossFilter, setRecordsCrossFilter] = useState({ query: '', key: 0 })
  const [formSessionKey, setFormSessionKey] = useState(0)
  const [authMode, setAuthMode] = useState(() =>
    typeof sessionStorage !== 'undefined' && sessionStorage.getItem('cardiopredict_admin_token') ? 'admin' : 'login'
  )
  const [pendingDoctor, setPendingDoctor] = useState(null)

  const handleUpdateDoctorUser = useCallback((updatedFields) => {
    setDoctorUser((prev) => {
      if (!prev) return null
      const merged = {
        ...prev,
        ...updatedFields,
        profilePhotoUrl: updatedFields.profilePhotoUrl ?? prev.profilePhotoUrl ?? null,
        profile_photo_url: updatedFields.profile_photo_url ?? prev.profile_photo_url ?? null,
      }
      try {
        if (localStorage.getItem(DOCTOR_AUTH_KEY)) {
          localStorage.setItem(DOCTOR_AUTH_KEY, JSON.stringify(merged))
        } else if (sessionStorage.getItem(DOCTOR_AUTH_KEY)) {
          sessionStorage.setItem(DOCTOR_AUTH_KEY, JSON.stringify(merged))
        }
      } catch {
        // Storage fallback
      }
      return merged
    })
  }, [])

  useEffect(() => {
    const handleSessionExpired = () => {
      clearAllSwrCache()
      setDoctorUser(null)
      setActivePage('dashboard')
      setSelectedRecordForPrediction(null)
      setPredictionDraft(null)
      setPredictionResultState(null)
      try {
        localStorage.removeItem(DOCTOR_AUTH_KEY)
        sessionStorage.removeItem(DOCTOR_AUTH_KEY)
        localStorage.removeItem('cardiopredict_access_token')
        localStorage.removeItem('cardiopredict_refresh_token')
        localStorage.removeItem('cardiopredict_current_doctor')
      } catch {
        // Storage fallback
      }
    }
    window.addEventListener('cardiopredict:session-expired', handleSessionExpired)

    const token = localStorage.getItem('cardiopredict_access_token')
    const hasStoredDoctor =
      Boolean(localStorage.getItem(DOCTOR_AUTH_KEY) || sessionStorage.getItem(DOCTOR_AUTH_KEY))
    if (token && hasStoredDoctor) {
      authorizedFetch('/auth/me')
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) {
            const localSavedPhoto =
              localStorage.getItem('cardiopredict_doctor_profile_photo') ||
              localStorage.getItem('cardiopredict_doctor_profile_photo_base64') ||
              localStorage.getItem(`cardiopredict_photo_${data.email}`)
            const finalPhoto = data.profile_photo_url || localSavedPhoto || null
            handleUpdateDoctorUser({
              name: data.full_name,
              email: data.email,
              role: data.role || 'Attending Physician',
              licenseNumber: data.license_number,
              specialty: data.specialty,
              profilePhotoUrl: finalPhoto,
              profile_photo_url: finalPhoto,
            })
          }
        })
        .catch(() => { })
    }

    return () => window.removeEventListener('cardiopredict:session-expired', handleSessionExpired)
  }, [handleUpdateDoctorUser])

  const handleLogin = (role, profile, authResponse, rememberMe) => {
    clearAllSwrCache()
    clearClinicalLocalCaches()
    setSelectedRecordForPrediction(null)
    setPredictionDraft(null)
    setPredictionResultState(null)
    if (role === 'ADMIN') {
      sessionStorage.setItem('cardiopredict_admin_token', authResponse.access_token)
      sessionStorage.setItem('cardiopredict_admin_profile', JSON.stringify(profile))
      localStorage.removeItem(DOCTOR_AUTH_KEY)
      sessionStorage.removeItem(DOCTOR_AUTH_KEY)
      localStorage.removeItem('cardiopredict_access_token')
      localStorage.removeItem('cardiopredict_refresh_token')
      localStorage.removeItem('cardiopredict_current_doctor')
      setDoctorUser(null)
      setAuthMode('admin')
      return
    }

    const localSavedPhoto =
      localStorage.getItem('cardiopredict_doctor_profile_photo') ||
      (profile?.email ? localStorage.getItem(`cardiopredict_photo_${profile.email}`) : null)
    const effectiveProfile = {
      ...profile,
      profilePhotoUrl: profile?.profilePhotoUrl || profile?.profile_photo_url || localSavedPhoto || null,
      profile_photo_url: profile?.profile_photo_url || profile?.profilePhotoUrl || localSavedPhoto || null,
    }

    setDoctorUser(effectiveProfile)
    setActivePage('dashboard')
    try {
      sessionStorage.removeItem('cardiopredict_admin_token')
      sessionStorage.removeItem('cardiopredict_admin_profile')
      if (rememberMe) {
        localStorage.setItem(DOCTOR_AUTH_KEY, JSON.stringify(effectiveProfile))
        sessionStorage.removeItem(DOCTOR_AUTH_KEY)
      } else {
        sessionStorage.setItem(DOCTOR_AUTH_KEY, JSON.stringify(effectiveProfile))
        localStorage.removeItem(DOCTOR_AUTH_KEY)
      }
    } catch {
      // Storage unavailable fallback
    }
  }

  const handleLogout = async () => {
    clearAllSwrCache()
    clearClinicalLocalCaches()
    const refreshToken = localStorage.getItem('cardiopredict_refresh_token')
    if (refreshToken) {
      try {
        await fetch(apiUrl('/auth/logout'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken }),
        })
      } catch (err) {
        console.warn('Backend logout revocation notice:', err)
      }
    }

    setDoctorUser(null)
    setActivePage('dashboard')
    setSelectedRecordForPrediction(null)
    setPredictionDraft(null)
    setPredictionResultState(null)
    try {
      localStorage.removeItem(DOCTOR_AUTH_KEY)
      sessionStorage.removeItem(DOCTOR_AUTH_KEY)
      localStorage.removeItem('cardiopredict_access_token')
      localStorage.removeItem('cardiopredict_refresh_token')
      localStorage.removeItem('cardiopredict_current_doctor')
      sessionStorage.removeItem('cardiopredict_admin_token')
      sessionStorage.removeItem('cardiopredict_admin_profile')
    } catch {
      // Storage unavailable fallback
    }
  }

  const scrollToTopSafe = () => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleSelectRecordForPrediction = (record) => {
    setSelectedRecordForPrediction(record)
    setPredictionDraft(null)
    setPredictionResultState(null)
    setFormSessionKey((k) => k + 1)
    setActivePage('prediction')
    scrollToTopSafe()
  }

  const handlePredictionSuccess = (resultPayload) => {
    setPredictionResultState(resultPayload)
    if (resultPayload?.draft) {
      setPredictionDraft(resultPayload.draft)
    }
    setActivePage('prediction-results')
    scrollToTopSafe()
  }

  const handleBackToPatientForm = () => {
    setFormSessionKey((k) => k + 1)
    setActivePage('prediction')
    scrollToTopSafe()
  }

  const handleStartNewAssessment = () => {
    setSelectedRecordForPrediction(null)
    setPredictionDraft(null)
    setPredictionResultState(null)
    setFormSessionKey((k) => k + 1)
    setActivePage('prediction')
    scrollToTopSafe()
  }

  if (!doctorUser) {
    let authView
    if (authMode === 'register') {
      authView = (
        <DoctorRegister
          onNavigateToLogin={() => setAuthMode('login')}
          onRegisterSuccess={(doctor) => {
            setPendingDoctor(doctor)
            setAuthMode('otp')
          }}
        />
      )
    } else if (authMode === 'otp') {
      authView = (
        <DoctorOtpVerification
          email={pendingDoctor?.email || ''}
          doctorData={pendingDoctor}
          onVerifiedSuccess={() => { }}
          onNavigateToLogin={() => setAuthMode('login')}
        />
      )
    } else if (authMode === 'admin') {
      authView = (
        <AdminDashboard
          onExitAdmin={() => setAuthMode('login')}
        />
      )
    } else {
      authView = (
        <UnifiedLogin
          onLogin={handleLogin}
          onNavigateToRegister={() => setAuthMode('register')}
        />
      )
    }

    return (
      <PageErrorBoundary key={`auth-${authMode}`} onReset={() => setAuthMode('login')}>
        <Suspense fallback={<RouteFallback />}>
          {authView}
        </Suspense>
      </PageErrorBoundary>
    )
  }

  return (
    <PageErrorBoundary key={`app-${activePage}`} onReset={() => setActivePage('dashboard')}>
      <AppLayout
        doctorUser={doctorUser}
        onLogout={handleLogout}
        activePage={activePage}
        onNavigate={(page) => {
          if (page === 'prediction') {
            setSelectedRecordForPrediction(null)
            setPredictionDraft(null)
            setFormSessionKey((k) => k + 1)
          } else if (page !== 'prediction-results') {
            setSelectedRecordForPrediction(null)
          }
          setRecordsCrossFilter((prev) => ({ query: '', key: prev.key + 1 }))
          setActivePage(page)
          scrollToTopSafe()
        }}
        onUpdateDoctorUser={handleUpdateDoctorUser}
      >
        <Suspense fallback={<RouteFallback />}>
          <AnimatePresence mode="wait">
            <PageTransition pageKey={activePage}>
              {activePage === 'dashboard' && (
                <DashboardHome doctorUser={doctorUser} onNavigate={setActivePage} />
              )}

              {activePage === 'prediction' && (
                <DoctorDashboard
                  key={selectedRecordForPrediction ? `rec-${selectedRecordForPrediction.id}-${formSessionKey}` : `pred-form-${formSessionKey}`}
                  doctorUser={doctorUser}
                  onLogout={handleLogout}
                  embedded={true}
                  initialRecord={selectedRecordForPrediction}
                  initialDraft={predictionDraft}
                  onPredictionSuccess={handlePredictionSuccess}
                  onUpdateDoctorUser={handleUpdateDoctorUser}
                />
              )}

              {activePage === 'prediction-results' && (
                <PredictionResultsPage
                  resultState={predictionResultState}
                  doctorUser={doctorUser}
                  onUpdateResultState={setPredictionResultState}
                  onBackToForm={handleBackToPatientForm}
                  onNewAssessment={handleStartNewAssessment}
                  onBackToDashboard={() => setActivePage('dashboard')}
                  onNavigateToAssessments={() => setActivePage('assessments')}
                  onNavigateToHistory={() => setActivePage('history')}
                />
              )}

              {activePage === 'assessments' && (
                <PatientAssessmentsPage
                  key={`asm-${recordsCrossFilter.key}`}
                  doctorUser={doctorUser}
                  initialSearch={recordsCrossFilter.query}
                  onNavigate={setActivePage}
                  onSelectForPrediction={handleSelectRecordForPrediction}
                  onNavigateToHistory={(query = '') => {
                    setRecordsCrossFilter((prev) => ({ query, key: prev.key + 1 }))
                    setActivePage('history')
                    scrollToTopSafe()
                  }}
                />
              )}

              {activePage === 'parameters' && (
                <ClinicalGuidePage onNavigate={setActivePage} />
              )}

              {activePage === 'history' && (
                <PredictionHistoryPage
                  key={`hist-${recordsCrossFilter.key}`}
                  doctorUser={doctorUser}
                  initialSearch={recordsCrossFilter.query}
                  onNavigate={setActivePage}
                  onSelectAssessment={(query = '') => {
                    setRecordsCrossFilter((prev) => ({ query, key: prev.key + 1 }))
                    setActivePage('assessments')
                    scrollToTopSafe()
                  }}
                />
              )}

              {activePage === 'counselling' && (
                <HeartHealthCounsellingPage onNavigate={setActivePage} />
              )}
            </PageTransition>
          </AnimatePresence>
        </Suspense>
      </AppLayout>
    </PageErrorBoundary>
  )
}
