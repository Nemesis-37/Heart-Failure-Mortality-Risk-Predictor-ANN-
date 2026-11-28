import React from 'react'
import { motion } from 'motion/react'
import StatusBadge, { type BadgeTone } from './StatusBadge.tsx'

export interface PageHeaderProps {
  badge?: string
  badgeTone?: BadgeTone
  badgeDot?: boolean
  title: React.ReactNode
  description?: React.ReactNode
  meta?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}

/**
 * PageHeader
 * ==========
 * Consistent Neural Pulse top page banner across clinical portal modules.
 */
export default function PageHeader({
  badge,
  badgeTone = 'cyan',
  badgeDot = false,
  title,
  description,
  meta,
  actions,
  className = '',
}: PageHeaderProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={['np-page-header', className].filter(Boolean).join(' ')}
    >
      <div className="np-page-header-copy">
        {badge && (
          <StatusBadge tone={badgeTone} dot={badgeDot} size="sm" className="np-page-header-badge">
            {badge}
          </StatusBadge>
        )}
        <h2 className="np-page-header-title">{title}</h2>
        {description && <p className="np-page-header-desc">{description}</p>}
        {meta && <div className="np-page-header-meta">{meta}</div>}
      </div>
      {actions && <div className="np-page-header-actions">{actions}</div>}
    </motion.section>
  )
}

export interface SectionHeaderProps {
  kicker?: string
  title: React.ReactNode
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}

/**
 * SectionHeader
 * =============
 * Standardized intra-page section heading with optional kicker and right-aligned slot.
 */
export function SectionHeader({
  kicker,
  title,
  subtitle,
  actions,
  className = '',
}: SectionHeaderProps) {
  return (
    <div className={['np-section-head', className].filter(Boolean).join(' ')}>
      <div>
        {kicker && <span className="np-section-kicker">{kicker}</span>}
        <h3 className="np-section-title">{title}</h3>
        {subtitle && <p className="np-section-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="np-section-head-actions">{actions}</div>}
    </div>
  )
}
