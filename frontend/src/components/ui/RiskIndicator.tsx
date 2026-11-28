import { useEffect, useId, useState } from 'react'
import { animate } from 'motion/react'

export interface RiskIndicatorProps {
  probability: number
  threshold?: number
  classificationLabel?: string
}

/**
 * RiskIndicator / ProbabilityRing
 * ===============================
 * SVG circular probability gauge with gradient stroke, outer risk-tier halo,
 * smooth Motion count-up honoring prefers-reduced-motion,
 * integrated 50% (0.50) decision-threshold tick mark, and SSR-safe fallback.
 */
export default function RiskIndicator({
  probability,
  threshold = 0.5,
  classificationLabel,
}: RiskIndicatorProps) {
  const uid = useId().replace(/:/g, '')
  const clamped = Math.min(1, Math.max(0, Number(probability) || 0))
  const pct = clamped * 100
  const isElevated = clamped >= threshold
  const tier = isElevated ? 'high' : clamped >= 0.35 ? 'moderate' : 'low'
  const [animatedPct, setAnimatedPct] = useState<number>(pct)
  const prefersReduced =
    typeof window === 'undefined' ||
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)

  useEffect(() => {
    if (prefersReduced) return
    const controls = animate(0, pct, {
      duration: 0.72,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setAnimatedPct(latest),
    })
    return () => controls?.stop?.()
  }, [pct, prefersReduced])

  const displayPct = prefersReduced ? pct : animatedPct

  const size = 224
  const strokeWidth = 14
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const animatedFrac = Math.min(1, Math.max(0, displayPct / 100))
  const dashOffset = circumference * (1 - animatedFrac)

  const angleRad = (-90 + animatedFrac * 360) * (Math.PI / 180)
  const cx = size / 2
  const cy = size / 2
  const dotX = cx + radius * Math.cos(angleRad)
  const dotY = cy + radius * Math.sin(angleRad)

  const threshAngleRad = (-90 + threshold * 360) * (Math.PI / 180)
  const threshX1 = cx + (radius - strokeWidth * 0.7) * Math.cos(threshAngleRad)
  const threshY1 = cy + (radius - strokeWidth * 0.7) * Math.sin(threshAngleRad)
  const threshX2 = cx + (radius + strokeWidth * 0.7) * Math.cos(threshAngleRad)
  const threshY2 = cy + (radius + strokeWidth * 0.7) * Math.sin(threshAngleRad)

  const strokeTone =
    tier === 'high' ? 'var(--risk-high)' : tier === 'moderate' ? 'var(--risk-moderate)' : 'var(--risk-low)'
  const gradStops =
    tier === 'high'
      ? ['#FB7185', '#FF2E54']
      : tier === 'moderate'
        ? ['#FBBF24', '#F59E0B']
        : ['#34D399', '#10B981']
  const gradId = `npRingGrad-${uid}`

  return (
    <div className="pr-gauge-wrapper">
      <div className={`pr-gauge-halo halo-${tier}`} aria-hidden="true" />
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="pr-gauge-svg"
        style={{ position: 'relative', zIndex: 1 }}
        role="img"
        aria-label={`Model-estimated probability gauge showing ${pct.toFixed(1)}% (${classificationLabel || (isElevated ? 'Elevated' : 'Lower')})`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={gradStops[0]} />
            <stop offset="100%" stopColor={gradStops[1]} />
          </linearGradient>
        </defs>

        <circle cx={cx} cy={cy} r={radius} fill="none" className="pr-gauge-track" strokeWidth={strokeWidth} />

        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${cx} ${cy})`}
        />

        {/* Integrated 0.50 decision threshold tick marker */}
        <line
          x1={threshX1}
          y1={threshY1}
          x2={threshX2}
          y2={threshY2}
          className="pr-gauge-threshold-tick"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {animatedFrac > 0 && (
          <circle cx={dotX} cy={dotY} r={5} fill="var(--bg-primary)" stroke={strokeTone} strokeWidth={3} />
        )}
      </svg>

      <div className="pr-gauge-center" style={{ zIndex: 2 }}>
        <span className="pr-gauge-kicker">
          {classificationLabel || (isElevated ? 'Elevated Tier' : 'Lower Tier')}
        </span>
        <span className={`pr-gauge-pct np-tabular ${isElevated ? 'is-elevated' : 'is-lower'}`}>
          {displayPct.toFixed(1)}%
        </span>
        <span className="pr-gauge-raw np-tabular">p = {clamped.toFixed(4)}</span>
      </div>
    </div>
  )
}

export const ProbabilityRing = RiskIndicator
