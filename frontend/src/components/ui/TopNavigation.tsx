import type React from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Camera, ChevronDown, LogOut, Menu, Moon, Plus, Search, Sun } from 'lucide-react'
import DoctorAvatar from '../DoctorAvatar.jsx'
import ThemeToggle from '../ThemeToggle.jsx'
import { PrimaryActionButton } from './Buttons.tsx'
import { prefetchRoute } from '../../utils/prefetch.js'
import type { DoctorUser } from '../../types/clinical.ts'

export interface TopNavigationProps {
  title: string
  subtitle: string
  activePage: string
  isDark: boolean
  profileMenuOpen: boolean
  profileMenuRef: React.Ref<HTMLDivElement>
  onOpenMobileMenu: () => void
  onOpenCommandPalette: () => void
  onSelectPage: (pageId: string) => void
  onToggleProfileMenu: () => void
  onCloseProfileMenu: () => void
  onOpenPhotoModal: () => void
  onToggleTheme: () => void
  onLogout: () => void
  doctorUser?: DoctorUser | null
  cleanDoctorName: string
  cleanRole: string
  avatarInitials: string
  photoUrl?: string | null
}

/**
 * TopNavigation
 * =============
 * Sticky functional frosted chrome bar providing mobile navigation access,
 * Cmd/Ctrl+K Command Palette trigger, primary New Prediction CTA, theme switcher,
 * and Physician Account dropdown menu.
 */
export default function TopNavigation({
  title,
  subtitle,
  activePage,
  isDark,
  profileMenuOpen,
  profileMenuRef,
  onOpenMobileMenu,
  onOpenCommandPalette,
  onSelectPage,
  onToggleProfileMenu,
  onCloseProfileMenu,
  onOpenPhotoModal,
  onToggleTheme,
  onLogout,
  doctorUser,
  cleanDoctorName,
  cleanRole,
  avatarInitials,
  photoUrl,
}: TopNavigationProps) {
  return (
    <header className="np-top-header">
      <div className="np-header-left">
        <button
          type="button"
          className="np-mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} strokeWidth={2} />
        </button>

        <div className="np-header-titles">
          <div className="np-header-title-row">
            <h1 className="np-header-title">{title}</h1>
          </div>
          <p className="np-header-subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="np-header-right">
        <button
          type="button"
          className="np-cmd-trigger"
          onClick={onOpenCommandPalette}
          aria-label="Open quick search command palette (Ctrl+K or Cmd+K)"
          title="Quick Search (⌘K / Ctrl+K)"
        >
          <Search size={14} strokeWidth={2.1} aria-hidden="true" />
          <span className="np-cmd-trigger-label">Quick Search</span>
          <kbd className="np-cmd-kbd">&#8984;K</kbd>
        </button>

        {activePage !== 'prediction' && (
          <PrimaryActionButton
            size="sm"
            onClick={() => onSelectPage('prediction')}
            onMouseEnter={() => prefetchRoute('prediction')}
            title="Launch Patient Risk Assessment form"
          >
            <Plus size={16} strokeWidth={2.3} aria-hidden="true" />
            <span className="np-header-cta-label">New Prediction</span>
          </PrimaryActionButton>
        )}

        <ThemeToggle />

        <div className="np-header-profile-menu-wrap" ref={profileMenuRef}>
          <button
            type="button"
            className="np-header-profile-pill"
            aria-haspopup="menu"
            aria-expanded={profileMenuOpen}
            onClick={onToggleProfileMenu}
            title={`${cleanDoctorName} — Profile & Preferences`}
          >
            <span className="np-avatar-ring" style={{ width: '30px', height: '30px' }} aria-hidden="true">
              <DoctorAvatar
                photoUrl={photoUrl}
                initials={avatarInitials}
                alt={cleanDoctorName}
                email={doctorUser?.email}
              />
            </span>
            <span className="np-header-profile-text">
              <span className="np-header-profile-name">{cleanDoctorName}</span>
              <span className="np-header-profile-role">{cleanRole}</span>
            </span>
            <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
          </button>

          <AnimatePresence>
            {profileMenuOpen && (
              <motion.div
                role="menu"
                aria-label="Physician Account Menu"
                className="np-profile-dropdown"
                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                transition={{ type: 'spring', bounce: 0, duration: 0.22 }}
                onKeyDown={(e) => {
                  const items = Array.from(
                    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')
                  )
                  const idx = items.indexOf(document.activeElement as HTMLButtonElement)
                  if (e.key === 'ArrowDown' && items.length > 0) {
                    e.preventDefault()
                    items[(idx + 1) % items.length].focus()
                  } else if (e.key === 'ArrowUp' && items.length > 0) {
                    e.preventDefault()
                    items[(idx - 1 + items.length) % items.length].focus()
                  } else if (e.key === 'Home' && items.length > 0) {
                    e.preventDefault()
                    items[0].focus()
                  } else if (e.key === 'End' && items.length > 0) {
                    e.preventDefault()
                    items[items.length - 1].focus()
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    onCloseProfileMenu()
                  }
                }}
              >
                <div className="np-dropdown-header">
                  <div style={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                    {cleanDoctorName}
                  </div>
                  <div className="np-dropdown-email">{doctorUser?.email || cleanRole}</div>
                </div>

                <button
                  type="button"
                  role="menuitem"
                  className="np-dropdown-item"
                  onClick={() => {
                    onCloseProfileMenu()
                    onOpenPhotoModal()
                  }}
                >
                  <Camera size={15} aria-hidden="true" />
                  <span>Update Profile Photo</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="np-dropdown-item"
                  onClick={() => {
                    onToggleTheme()
                    onCloseProfileMenu()
                  }}
                >
                  {isDark ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
                  <span>Switch to {isDark ? 'Light' : 'Dark'} Theme</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="np-dropdown-item is-danger"
                  onClick={() => {
                    onCloseProfileMenu()
                    onLogout()
                  }}
                >
                  <LogOut size={15} aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}
