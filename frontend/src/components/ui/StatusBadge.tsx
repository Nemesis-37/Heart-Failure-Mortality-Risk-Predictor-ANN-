import React from 'react'

export type BadgeTone = 'low' | 'moderate' | 'high' | 'cyan' | 'violet' | 'blue' | 'neutral'

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
  dot?: boolean
  size?: 'sm' | 'md'
  children?: React.ReactNode
}

/**
 * StatusBadge
 * ===========
 * Semantic status chip for clinical indicators. Clinical risk tones
 * (low, moderate, high) are reserved strictly for clinical/risk context.
 */
export default function StatusBadge({
  tone = 'neutral',
  dot = false,
  size = 'md',
  className = '',
  children,
  ...rest
}: StatusBadgeProps) {
  return (
    <span
      className={['np-status-badge', `np-badge-${tone}`, `np-badge-${size}`, className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {dot && <span className="np-status-dot" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  )
}
