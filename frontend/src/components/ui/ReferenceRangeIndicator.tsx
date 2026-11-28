import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import type { ReferenceRangeStatus } from '../../types/clinical.ts'

export interface ReferenceRangeIndicatorProps {
  status?: ReferenceRangeStatus | null
}

/**
 * ReferenceRangeIndicator
 * =======================
 * 2px dynamic reference-range bottom bar + informational non-color caption.
 * Strictly informational; does not diagnose or block valid submissions.
 */
export default function ReferenceRangeIndicator({ status }: ReferenceRangeIndicatorProps) {
  const state = status?.state || 'empty'
  const label = status?.label || ''
  const hint = status?.hint || ''

  const StatusIcon =
    state === 'within'
      ? CheckCircle2
      : state === 'borderline' || state === 'critical'
        ? AlertTriangle
        : Info

  return (
    <>
      <div className="np-ref-indicator-track" aria-hidden="true">
        <div className={`np-ref-indicator-bar is-${state}`} />
      </div>
      {label && (
        <div className={`np-ref-status-caption is-${state}`} title={hint} aria-live="polite">
          <span className="np-ref-status-label">
            <StatusIcon size={12} strokeWidth={2.1} aria-hidden="true" />
            <span>{label}</span>
          </span>
          {state !== 'neutral' && state !== 'empty' && (
            <span className="np-ref-info-tag">Ref info</span>
          )}
        </div>
      )}
    </>
  )
}
