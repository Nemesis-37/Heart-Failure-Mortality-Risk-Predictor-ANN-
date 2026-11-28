import { motion } from 'motion/react'
import { Activity, ChevronLeft, LogOut, X, type LucideIcon } from 'lucide-react'
import DoctorAvatar from '../DoctorAvatar.jsx'
import { prefetchRoute } from '../../utils/prefetch.js'
import type { DoctorUser, NavItemConfig } from '../../types/clinical.ts'

export interface SidebarNavItem extends NavItemConfig {
  icon: LucideIcon
}

export interface SidebarProps {
  navItems: SidebarNavItem[]
  activePage: string
  collapsed: boolean
  mobileMenuOpen: boolean
  onToggleCollapsed: () => void
  onCloseMobile: () => void
  onSelectPage: (pageId: string) => void
  onOpenPhotoModal: () => void
  onLogout: () => void
  doctorUser?: DoctorUser | null
  cleanDoctorName: string
  cleanRole: string
  avatarInitials: string
  photoUrl?: string | null
}

/**
 * Sidebar
 * =======
 * Apple HIG split-view collapsible navigation rail in frosted functional Liquid Glass.
 */
export default function Sidebar({
  navItems,
  activePage,
  collapsed,
  mobileMenuOpen,
  onToggleCollapsed,
  onCloseMobile,
  onSelectPage,
  onOpenPhotoModal,
  onLogout,
  doctorUser,
  cleanDoctorName,
  cleanRole,
  avatarInitials,
  photoUrl,
}: SidebarProps) {
  return (
    <aside
      className={`np-sidebar ${mobileMenuOpen ? 'is-mobile-open' : ''}`}
      aria-label="Main Navigation"
    >
      <div className="np-sidebar-header">
        <button
          type="button"
          className="np-brand-btn"
          onClick={() => onSelectPage('dashboard')}
          aria-label="Return to Doctor Dashboard"
        >
          <span className="np-brand-mark" aria-hidden="true">
            <Activity size={20} strokeWidth={2.2} />
          </span>
          {!collapsed && (
            <span className="np-brand-text">
              <span className="np-brand-name">CardioPredict</span>
              <span className="np-brand-tag">Neural Pulse</span>
            </span>
          )}
        </button>

        <button
          type="button"
          className="np-icon-btn np-sidebar-collapse-btn"
          onClick={onToggleCollapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronLeft
            size={16}
            strokeWidth={2.2}
            style={{
              transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </button>

        {mobileMenuOpen && (
          <button
            type="button"
            className="np-icon-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <nav className="np-sidebar-nav">
        <div className="np-sidebar-section-label">
          {!collapsed ? 'Clinical Workspace' : '•••'}
        </div>

        {navItems.map((item) => {
          const IconComp = item.icon
          const isActive =
            activePage === item.id ||
            (item.id === 'prediction' && activePage === 'prediction-results')

          return (
            <button
              key={item.id}
              type="button"
              className={`np-nav-item ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectPage(item.id)}
              onMouseEnter={() => prefetchRoute(item.id)}
              onFocus={() => prefetchRoute(item.id)}
              title={collapsed ? item.label : undefined}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <motion.span
                  layoutId="np-sidebar-active-pill"
                  className="np-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  aria-hidden="true"
                />
              )}
              <span className="np-nav-icon" aria-hidden="true">
                <IconComp size={18} strokeWidth={1.9} />
              </span>
              {!collapsed && (
                <>
                  <span className="np-nav-label">{item.label}</span>
                  {item.badge && <span className="np-nav-badge np-tabular">{item.badge}</span>}
                </>
              )}
            </button>
          )
        })}
      </nav>

      <div className="np-sidebar-footer">
        <button
          type="button"
          className="np-sidebar-profile"
          onClick={onOpenPhotoModal}
          title={`${cleanDoctorName} — Manage profile photo`}
        >
          <span className="np-avatar-ring" aria-hidden="true">
            <DoctorAvatar
              photoUrl={photoUrl}
              initials={avatarInitials}
              alt={cleanDoctorName}
              email={doctorUser?.email}
            />
          </span>
          {!collapsed && (
            <span className="np-profile-meta">
              <span className="np-profile-name">{cleanDoctorName}</span>
              <span className="np-profile-role">{cleanRole}</span>
            </span>
          )}
        </button>

        <button
          type="button"
          className="np-signout-btn"
          onClick={onLogout}
          title="Sign out of CardioPredict"
          aria-label="Sign out"
        >
          <LogOut size={16} strokeWidth={1.9} aria-hidden="true" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  )
}
