import { motion } from 'motion/react'
import type { LucideIcon } from 'lucide-react'

export type MetricAccent = 'cyan' | 'blue' | 'violet' | 'low' | 'moderate' | 'high'

export interface MetricCardProps {
  label: string
  value: React.ReactNode
  subtext?: React.ReactNode
  periodLabel?: string
  icon?: LucideIcon
  accent?: MetricAccent
  loading?: boolean
  index?: number
  className?: string
}

/**
 * MetricCard
 * ==========
 * Tabular numeral clinical metric card with restrained top-edge lighting
 * and subtle entrance motion. Never fabricates figures; displays `—` when null.
 */
export default function MetricCard({
  label,
  value,
  subtext,
  periodLabel,
  icon: Icon,
  accent = 'cyan',
  loading = false,
  index = 0,
  className = '',
}: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className={['np-metric-card', `np-metric-${accent}`, className].filter(Boolean).join(' ')}
    >
      <div className="np-metric-header">
        <span className="np-metric-label">{label}</span>
        {Icon && (
          <span className="np-metric-icon" aria-hidden="true">
            <Icon size={16} strokeWidth={1.9} />
          </span>
        )}
      </div>

      <div className="np-metric-value np-tabular">
        {loading ? <span className="np-skeleton-inline" aria-label="Loading metric" /> : value}
      </div>

      <div className="np-metric-footer">
        <span className="np-metric-subtext">{subtext}</span>
        {periodLabel && <span className="np-metric-period np-tabular">{periodLabel}</span>}
      </div>
    </motion.div>
  )
}

export const PrecisionMetric = MetricCard
