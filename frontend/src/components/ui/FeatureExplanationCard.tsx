import { Stethoscope } from 'lucide-react'
import { buildFeatureExplanation, formatCohortAverage } from '../../utils/featureExplanations.js'
import type { FeatureContribution } from '../../types/clinical.ts'

export interface FeatureExplanationCardProps {
  item: FeatureContribution
  rankIndex: number
  isHighlighted?: boolean
  isSelected?: boolean
}

/**
 * FeatureExplanationCard
 * ======================
 * Structured, scannable feature contribution explanation card with:
 * - Stable DOM id for chart click-to-scroll highlight targeting
 * - Clear Logit Impact badge (`Logit Impact: -1.145`)
 * - Genuine Dataset cohort average comparison when `cohort_mean` is returned by the model
 * - Clear non-modifiable indicator for demographic factors (Age, Biological Sex)
 * - Styled Clinical Review / Next Step callout with Stethoscope icon & 3px left accent border
 */
export default function FeatureExplanationCard({
  item,
  rankIndex,
  isHighlighted = false,
  isSelected = false,
}: FeatureExplanationCardProps) {
  const exp = buildFeatureExplanation(item)
  const contrib = Number(item.contribution || 0)
  const isPos = contrib > 1e-9
  const isNeg = contrib < -1e-9
  const cohortDisplay = formatCohortAverage(item)
  const isNonModifiable = item.modifiable === false || item.feature === 'age' || item.feature === 'sex'

  return (
    <article
      id={`exp-card-${item.feature}`}
      tabIndex={-1}
      className={[
        'pr-exp-card',
        isPos ? 'card-pos' : isNeg ? 'card-neg' : 'card-neutral',
        isHighlighted ? 'is-highlighted' : '',
        isSelected && !isHighlighted ? 'is-selected-card' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="pr-exp-card-top">
        <div>
          <div className="pr-exp-rank-row">
            <span className="pr-exp-rank-badge np-tabular">#{rankIndex + 1}</span>
            <span className="pr-exp-strength">{exp.strengthTag}</span>
            {isNonModifiable && (
              <span className="pr-modifiable-pill">Non-modifiable context</span>
            )}
          </div>
          <h3 className="pr-exp-title">{item.label}</h3>
        </div>
        <div className="pr-exp-val-chip">
          <span className="pr-exp-val-label">Patient value</span>
          <strong className="pr-exp-val-text np-tabular">{item.display_value}</strong>
        </div>
      </div>

      {cohortDisplay && (
        <div className="pr-cohort-compare np-tabular">
          <span>
            Patient value: <strong style={{ color: 'var(--text-primary)' }}>{item.display_value}</strong>
          </span>
          <span>
            Dataset cohort average: <strong style={{ color: 'var(--accent-cyan)' }}>{cohortDisplay}</strong>
          </span>
        </div>
      )}

      <div className={`pr-exp-direction-row ${isPos ? 'dir-pos' : isNeg ? 'dir-neg' : 'dir-neutral'}`}>
        <span className="pr-dir-indicator" aria-hidden="true" />
        <span className="pr-dir-text">{exp.directionSummary}</span>
        <span className="pr-dir-mag np-tabular font-mono">Logit Impact: {exp.signedContrib}</span>
      </div>

      <div className="pr-exp-block">
        <h4>Why it matters in this prediction</h4>
        <p>{exp.whyItMatters}</p>
      </div>

      <div
        className={`pr-exp-block pr-next-step-block ${
          isPos ? 'callout-pos' : isNeg ? 'callout-neg' : 'callout-neutral'
        }`}
      >
        <div className="pr-next-step-header">
          <Stethoscope
            size={14}
            strokeWidth={2}
            style={{
              color: isPos ? 'var(--risk-high-text, var(--risk-high))' : isNeg ? 'var(--risk-low)' : 'var(--risk-moderate)',
              flexShrink: 0,
            }}
            aria-hidden="true"
          />
          <h4 style={{ margin: 0 }}>Clinical Review / Next Step</h4>
        </div>
        <p>{exp.clinicalNextStep}</p>
      </div>
    </article>
  )
}
