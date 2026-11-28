import { useCallback, useRef } from 'react'
import type React from 'react'
import { motion } from 'motion/react'
import { ArrowUpRight, type LucideIcon } from 'lucide-react'

export interface WorkflowCardProps {
  step: number | string
  title: string
  description: string
  actionLabel: string
  icon?: LucideIcon
  onClick?: () => void
  index?: number
}

/**
 * WorkflowCard
 * ============
 * Numbered workflow guide card supporting subgrid alignment,
 * DOM-ref cursor spotlight, contextual icon, and keyboard-accessible navigation.
 */
export default function WorkflowCard({
  step,
  title,
  description,
  actionLabel,
  icon: Icon,
  onClick,
  index = 0,
}: WorkflowCardProps) {
  const ref = useRef<HTMLElement | null>(null)

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    ref.current.style.setProperty('--spot-x', `${e.clientX - rect.left}px`)
    ref.current.style.setProperty('--spot-y', `${e.clientY - rect.top}px`)
  }, [])

  const isInteractive = typeof onClick === 'function'

  const content = (
    <>
      <span className="np-spotlight-glow" aria-hidden="true" />
      <div className="np-workflow-top">
        <span className="np-workflow-num np-tabular">{String(step).padStart(2, '0')}</span>
        {Icon && (
          <span className="np-workflow-icon" aria-hidden="true">
            <Icon size={16} strokeWidth={1.85} />
          </span>
        )}
      </div>

      <h4 className="np-workflow-title">{title}</h4>
      <p className="np-workflow-desc">{description}</p>

      <div className="np-workflow-footer">
        <span className="np-workflow-action">
          <span>{actionLabel}</span>
          {isInteractive && <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />}
        </span>
      </div>
    </>
  )

  if (isInteractive) {
    return (
      <motion.button
        ref={ref as React.Ref<HTMLButtonElement>}
        type="button"
        onPointerMove={handlePointerMove}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, delay: Math.min(index * 0.045, 0.28), ease: [0.22, 1, 0.36, 1] }}
        className="np-workflow-card np-spotlight-surface is-interactive"
        onClick={onClick}
      >
        {content}
      </motion.button>
    )
  }

  return (
    <motion.div
      ref={ref as React.Ref<HTMLDivElement>}
      onPointerMove={handlePointerMove}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.045, 0.28), ease: [0.22, 1, 0.36, 1] }}
      className="np-workflow-card np-spotlight-surface"
    >
      {content}
    </motion.div>
  )
}
