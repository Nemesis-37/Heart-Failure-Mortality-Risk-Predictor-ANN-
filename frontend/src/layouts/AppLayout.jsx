import React, { useState, useEffect, useRef, lazy, Suspense } from 'react'
import {
  Activity,
  BookOpen,
  ClipboardList,
  Clock,
  HeartHandshake,
  LayoutDashboard,
} from 'lucide-react'
import { AppShell } from '../components/ui/index.js'
import { useTheme } from '../context/ThemeContext.jsx'

const DoctorProfilePhotoModal = lazy(() => import('../components/DoctorProfilePhotoModal.jsx'))
const CommandPalette = lazy(() => import('../components/ui/CommandPalette.jsx'))

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Doctor Dashboard', icon: LayoutDashboard, badge: null },
  { id: 'prediction', label: 'Patient Risk Assessment', icon: Activity, badge: null },
  { id: 'assessments', label: 'Patient Assessments', icon: ClipboardList, badge: null },
  { id: 'history', label: 'Prediction History', icon: Clock, badge: null },
  { id: 'parameters', label: 'Biomarker Guide', icon: BookOpen, badge: '11' },
  { id: 'counselling', label: 'Heart Health Counselling', icon: HeartHandshake, badge: null },
]

function getPageMeta(activePage) {
  switch (activePage) {
    case 'dashboard':
      return {
        title: 'Doctor Dashboard',
        subtitle: 'Overview of clinical risk assessments and Logistic Regression analytics',
      }
    case 'prediction':
      return {
        title: 'Patient Risk Assessment',
        subtitle: 'Enter 11 baseline clinical biomarkers to generate an individualized estimate',
      }
    case 'prediction-results':
      return {
        title: 'Prediction Results',
        subtitle: 'Model-estimated probability, feature contributions, and clinical review notes',
      }
    case 'assessments':
      return {
        title: 'Patient Assessments',
        subtitle: 'Search, review, and manage stored patient biomarker profiles',
      }
    case 'parameters':
      return {
        title: 'Biomarker Guide',
        subtitle: 'Reference definitions, cohort ranges, and scaling rules for all 11 model variables',
      }
    case 'history':
      return {
        title: 'Prediction History',
        subtitle: 'Audit log of previous model-generated assessments and probability outputs',
      }
    case 'counselling':
      return {
        title: 'Heart Health Counselling',
        subtitle: 'Structured patient education checklists across six lifestyle domains',
      }
    default:
      return {
        title: 'Clinical Intelligence',
        subtitle: 'Clinical Decision Support Workspace',
      }
  }
}

export default function AppLayout({
  doctorUser,
  onLogout,
  activePage,
  onNavigate,
  onUpdateDoctorUser,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [showPhotoModal, setShowPhotoModal] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const profileMenuRef = useRef(null)
  const { isDark, toggleTheme } = useTheme()

  const cleanDoctorName = (doctorUser?.name || 'Doctor')
    .replace(/^Dr\.\s*Dr\.\s*/i, 'Dr. ')
    .replace(/^Dr\.\s*Dr\b/i, 'Dr. ')
  const cleanRole = doctorUser?.role || 'Attending Physician'

  const avatarInitials =
    doctorUser?.avatarInitials ||
    cleanDoctorName
      .replace(/^Dr\.\s*/i, '')
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() ||
    'DR'

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault()
        setProfileMenuOpen(false)
        setMobileMenuOpen(false)
        setCommandPaletteOpen((prev) => !prev)
        return
      }
      if (e.key === 'Escape') {
        setProfileMenuOpen(false)
        setMobileMenuOpen(false)
      }
    }
    const onClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('mousedown', onClickOutside)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mousedown', onClickOutside)
    }
  }, [])

  const handleNavClick = (pageId) => {
    onNavigate(pageId)
    setMobileMenuOpen(false)
  }

  const pageMeta = getPageMeta(activePage)
  const photoUrl = doctorUser?.profilePhotoUrl || doctorUser?.profile_photo_url

  return (
    <AppShell
      navItems={NAV_ITEMS}
      activePage={activePage}
      pageTitle={pageMeta.title}
      pageSubtitle={pageMeta.subtitle}
      collapsed={collapsed}
      mobileMenuOpen={mobileMenuOpen}
      profileMenuOpen={profileMenuOpen}
      profileMenuRef={profileMenuRef}
      isDark={isDark}
      doctorUser={doctorUser}
      cleanDoctorName={cleanDoctorName}
      cleanRole={cleanRole}
      avatarInitials={avatarInitials}
      photoUrl={photoUrl}
      onToggleCollapsed={() => setCollapsed((c) => !c)}
      onOpenMobileMenu={() => setMobileMenuOpen(true)}
      onCloseMobileMenu={() => setMobileMenuOpen(false)}
      onSelectPage={handleNavClick}
      onOpenCommandPalette={() => setCommandPaletteOpen(true)}
      onToggleProfileMenu={() => setProfileMenuOpen((open) => !open)}
      onCloseProfileMenu={() => setProfileMenuOpen(false)}
      onOpenPhotoModal={() => setShowPhotoModal(true)}
      onToggleTheme={toggleTheme}
      onLogout={onLogout}
      overlays={
        <>
          <Suspense fallback={null}>
            <CommandPalette
              open={commandPaletteOpen}
              onClose={() => setCommandPaletteOpen(false)}
              onNavigate={handleNavClick}
              doctorUser={doctorUser}
            />
          </Suspense>

          {showPhotoModal && (
            <Suspense fallback={null}>
              <DoctorProfilePhotoModal
                isOpen={showPhotoModal}
                onClose={() => setShowPhotoModal(false)}
                doctorUser={doctorUser}
                currentPhotoUrl={photoUrl}
                onPhotoUpdated={(newPhotoUrl) => {
                  if (onUpdateDoctorUser) {
                    onUpdateDoctorUser({ profilePhotoUrl: newPhotoUrl, profile_photo_url: newPhotoUrl })
                  }
                }}
              />
            </Suspense>
          )}
        </>
      }
    >
      {children}
    </AppShell>
  )
}
