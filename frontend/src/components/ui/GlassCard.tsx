import React, { useCallback, useRef } from 'react'

export type SurfaceVariant = 'glass' | 'content' | 'elevated' | 'subtle'

export interface GlassCardProps extends React.HTMLAttributes<HTMLElement> {
  as?: React.ElementType
  variant?: SurfaceVariant
  spotlight?: boolean
  hoverable?: boolean
  children?: React.ReactNode
}

/**
 * GlassCard
 * =========
 * Neural Pulse surface container adhering to Apple HIG 2-layer discipline:
 * - Functional floating overlays ('glass' / 'elevated') preserve translucent blur.
 * - Clinical content cards ('content' default / 'subtle') render crisp high-legibility material.
 * - Optional DOM-ref cursor spotlight updates CSS vars without React state churn.
 */
export default function GlassCard({
  as: Component = 'div',
  variant = 'content',
  spotlight = false,
  hoverable = false,
  className = '',
  children,
  onPointerMove,
  ...rest
}: GlassCardProps) {
  const cardRef = useRef<HTMLElement | null>(null)

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (spotlight && cardRef.current) {
        const rect = cardRef.current.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top
        cardRef.current.style.setProperty('--spot-x', `${x}px`)
        cardRef.current.style.setProperty('--spot-y', `${y}px`)
      }
      if (onPointerMove) onPointerMove(e)
    },
    [spotlight, onPointerMove]
  )

  return (
    <Component
      ref={cardRef}
      onPointerMove={spotlight ? handlePointerMove : onPointerMove}
      className={[
        'np-surface',
        `np-surface-${variant}`,
        spotlight ? 'np-spotlight-surface' : '',
        hoverable ? 'np-surface-hoverable' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {spotlight && <span className="np-spotlight-glow" aria-hidden="true" />}
      {children}
    </Component>
  )
}

export const GlassPanel = GlassCard
