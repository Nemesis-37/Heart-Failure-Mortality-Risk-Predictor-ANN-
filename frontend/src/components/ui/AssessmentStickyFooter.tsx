import { Activity, CheckCircle2, RotateCcw } from 'lucide-react'
import { PrimaryActionButton, SecondaryButton } from './Buttons.tsx'

export interface AssessmentStickyFooterProps {
  completedCount?: number
  totalCount?: number
  patientRefReady?: boolean
  loading?: boolean
  canSubmit?: boolean
  onReset: () => void
}

/**
 * AssessmentStickyFooter
 * ======================
 * Floating bottom frosted glass progress & submit bar for Patient Risk Assessment.
 */
export default function AssessmentStickyFooter({
  completedCount = 0,
  totalCount = 11,
  patientRefReady = false,
  loading = false,
  canSubmit = true,
  onReset,
}: AssessmentStickyFooterProps) {
  const pct = Math.min(100, Math.round((completedCount / Math.max(1, totalCount)) * 100))
  const allComplete = completedCount === totalCount && patientRefReady
  const remaining = Math.max(0, totalCount - completedCount)

  return (
    <div
      className="np-sticky-footer"
      role="region"
      aria-label="Assessment completion status and submission controls"
    >
      <div className="np-sticky-progress-col">
        <div className="np-sticky-progress-meta" aria-live="polite">
          <CheckCircle2
            size={15}
            style={{ color: allComplete ? 'var(--risk-low)' : 'var(--accent-cyan)', flexShrink: 0 }}
            aria-hidden="true"
          />
          <span className="np-tabular">
            {completedCount} / {totalCount} Biomarkers Completed
          </span>
          {!patientRefReady ? (
            <span className="np-sticky-hint">
              (+ Patient ID required)
            </span>
          ) : remaining > 0 ? (
            <span className="np-sticky-hint np-tabular">
              ({remaining} remaining)
            </span>
          ) : (
            <span className="np-sticky-hint is-ready">
              Ready to compute
            </span>
          )}
        </div>
        <div className="np-sticky-bar-track" aria-hidden="true">
          <div className="np-sticky-bar-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="np-sticky-actions">
        <SecondaryButton onClick={onReset} disabled={loading}>
          <RotateCcw size={14} aria-hidden="true" />
          <span>Reset Form</span>
        </SecondaryButton>

        <PrimaryActionButton
          type="submit"
          size="lg"
          loading={loading}
          disabled={loading || !canSubmit}
          aria-disabled={loading || !canSubmit}
          title={
            !canSubmit && !loading
              ? 'Complete Patient Reference ID and all 11 required clinical parameters to generate a prediction'
              : undefined
          }
          className="assessment-submit-btn"
        >
          {!loading && <Activity size={18} strokeWidth={2.2} aria-hidden="true" />}
          <span>{loading ? 'Generating Assessment...' : 'Generate Prediction'}</span>
        </PrimaryActionButton>
      </div>
    </div>
  )
}
