import React, { useId } from 'react'
import { motion } from 'motion/react'
import { Check } from 'lucide-react'

export interface SegmentedClinicalToggleProps {
  labelId?: string
  errorId?: string
  value: number | null | undefined
  onChange: (nextValue: 0 | 1) => void
  disabled?: boolean
  hasError?: boolean
  zeroLabel?: string
  oneLabel?: string
  variant?: 'clinical' | 'demographic'
}

/**
 * SegmentedClinicalToggle / SegmentedToggle
 * =========================================
 * Apple HIG tactile pill control with Motion layoutId spring indicator and
 * ArrowLeft / ArrowRight / Home / End keyboard navigation for binary traits.
 */
export default function SegmentedClinicalToggle({
  labelId,
  errorId,
  value,
  onChange,
  disabled = false,
  hasError = false,
  zeroLabel = 'No (0)',
  oneLabel = 'Yes (1)',
  variant = 'clinical',
}: SegmentedClinicalToggleProps) {
  const thumbId = useId()

  const handleOptionKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentVal: 0 | 1) => {
    if (disabled) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'End') {
      e.preventDefault()
      onChange(1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'Home') {
      e.preventDefault()
      onChange(0)
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      onChange(currentVal)
    }
  }

  const isZero = value === 0
  const isOne = value === 1
  const oneActiveClass = variant === 'demographic' ? 'is-active-demographic' : 'is-active-positive'

  return (
    <div
      className={`np-seg-toggle ${hasError ? 'has-error' : ''}`}
      role="radiogroup"
      aria-labelledby={labelId}
      aria-invalid={hasError || undefined}
      aria-describedby={hasError && errorId ? errorId : undefined}
    >
      <button
        type="button"
        role="radio"
        aria-checked={isZero}
        className={`np-seg-pill-btn ${isZero ? 'is-active-zero' : ''}`}
        onClick={() => onChange(0)}
        onKeyDown={(e) => handleOptionKeyDown(e, 0)}
        disabled={disabled}
      >
        {isZero && (
          <motion.span
            layoutId={`seg-thumb-${thumbId}`}
            className="np-seg-thumb is-zero"
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            aria-hidden="true"
          />
        )}
        <span className="np-seg-pill-content">
          {isZero && <Check size={13} strokeWidth={2.4} aria-hidden="true" />}
          <span>{zeroLabel}</span>
        </span>
      </button>

      <button
        type="button"
        role="radio"
        aria-checked={isOne}
        className={`np-seg-pill-btn ${isOne ? oneActiveClass : ''}`}
        onClick={() => onChange(1)}
        onKeyDown={(e) => handleOptionKeyDown(e, 1)}
        disabled={disabled}
      >
        {isOne && (
          <motion.span
            layoutId={`seg-thumb-${thumbId}`}
            className={`np-seg-thumb ${variant === 'demographic' ? 'is-demographic' : 'is-positive'}`}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            aria-hidden="true"
          />
        )}
        <span className="np-seg-pill-content">
          {isOne && <Check size={13} strokeWidth={2.4} aria-hidden="true" />}
          <span>{oneLabel}</span>
        </span>
      </button>
    </div>
  )
}

export const SegmentedToggle = SegmentedClinicalToggle
