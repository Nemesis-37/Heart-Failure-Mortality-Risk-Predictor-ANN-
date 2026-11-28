import React from 'react'
import { AnimatePresence, motion } from 'motion/react'
import AmbientBackground from './AmbientBackground.tsx'
import Sidebar, { type SidebarNavItem } from './Sidebar.tsx'
import TopNavigation from './TopNavigation.tsx'
import type { DoctorUser } from '../../types/clinical.ts'

export interface AppShellProps {
  navItems: SidebarNavItem[]
  activePage: string
  pageTitle: string
  pageSubtitle: string
  collapsed: boolean
  mobileMenuOpen: boolean
  profileMenuOpen: boolean
  profileMenuRef: React.Ref<HTMLDivElement>
  isDark: boolean
  doctorUser?: DoctorUser | null
  cleanDoctorName: string
  cleanRole: string
  avatarInitials: string
  photoUrl?: string | null
  onToggleCollapsed: () => void
  onOpenMobileMenu: () => void
  onCloseMobileMenu: () => void
  onSelectPage: (pageId: string) => void
  onOpenCommandPalette: () => void
  onToggleProfileMenu: () => void
  onCloseProfileMenu: () => void
  onOpenPhotoModal: () => void
  onToggleTheme: () => void
  onLogout: () => void
  overlays?: React.ReactNode
  children: React.ReactNode
}

/**
 * AppShell
 * ========
 * Unified Neural Pulse responsive clinical application shell featuring:
 * - Keyboard Skip Link
 * - Obsidian/Frost Ambient backdrop
 * - Collapsible Liquid Glass Sidebar + mobile drawer scrim
 * - Sticky frosted TopNavigation header
 * - Documented Main content landmark + footer
 */
export default function AppShell({
  navItems,
  activePage,
  pageTitle,
  pageSubtitle,
  collapsed,
  mobileMenuOpen,
  profileMenuOpen,
  profileMenuRef,
  isDark,
  doctorUser,
  cleanDoctorName,
  cleanRole,
  avatarInitials,
  photoUrl,
  onToggleCollapsed,
  onOpenMobileMenu,
  onCloseMobileMenu,
  onSelectPage,
  onOpenCommandPalette,
  onToggleProfileMenu,
  onCloseProfileMenu,
  onOpenPhotoModal,
  onToggleTheme,
  onLogout,
  overlays,
  children,
}: AppShellProps) {
  return (
    <div className={`np-shell app-layout ${collapsed ? 'is-collapsed sidebar-collapsed' : ''}`}>
      <a href="#np-main-content" className="np-skip-link">
        Skip to clinical workspace
      </a>

      <AmbientBackground variant="portal" />

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            className="np-sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onCloseMobileMenu}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <Sidebar
        navItems={navItems}
        activePage={activePage}
        collapsed={collapsed}
        mobileMenuOpen={mobileMenuOpen}
        onToggleCollapsed={onToggleCollapsed}
        onCloseMobile={onCloseMobileMenu}
        onSelectPage={onSelectPage}
        onOpenPhotoModal={onOpenPhotoModal}
        onLogout={onLogout}
        doctorUser={doctorUser}
        cleanDoctorName={cleanDoctorName}
        cleanRole={cleanRole}
        avatarInitials={avatarInitials}
        photoUrl={photoUrl}
      />

      <div className="np-main-wrapper">
        <TopNavigation
          title={pageTitle}
          subtitle={pageSubtitle}
          activePage={activePage}
          isDark={isDark}
          profileMenuOpen={profileMenuOpen}
          profileMenuRef={profileMenuRef}
          onOpenMobileMenu={onOpenMobileMenu}
          onOpenCommandPalette={onOpenCommandPalette}
          onSelectPage={onSelectPage}
          onToggleProfileMenu={onToggleProfileMenu}
          onCloseProfileMenu={onCloseProfileMenu}
          onOpenPhotoModal={onOpenPhotoModal}
          onToggleTheme={onToggleTheme}
          onLogout={onLogout}
          doctorUser={doctorUser}
          cleanDoctorName={cleanDoctorName}
          cleanRole={cleanRole}
          avatarInitials={avatarInitials}
          photoUrl={photoUrl}
        />

        <main id="np-main-content" className="np-content-body" tabIndex={-1}>
          {children}
        </main>

        <footer className="np-global-footer">
          <p>
            CardioPredict &bull; Heart Failure Mortality Risk Predictor &bull; Educational Clinical Decision-Support Prototype
          </p>
        </footer>
      </div>

      {overlays}
    </div>
  )
}
