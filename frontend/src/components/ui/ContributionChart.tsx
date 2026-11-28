import { useState } from 'react'
import { motion } from 'motion/react'
import type { FeatureContribution } from '../../types/clinical.ts'

export interface ContributionChartProps {
  contributions?: FeatureContribution[]
  selectedFeature?: string | null
  onSelectFeature?: (featureKey: string) => void
}

/**
 * ContributionChart / FeatureImpactChart
 * ======================================
 * Interactive Logistic Regression diverging horizontal log-odds bar chart.
 * - Center baseline at 0.00 (linear log-odds space)
 * - Reference gridlines scaled symmetrically to contribution bounds
 * - Negative contributions left (decreased log-odds); positive right (increased log-odds)
 * - Keyboard-accessible rows support immediate focused inspection + scroll to card
 */
export default function ContributionChart({
  contributions = [],
  selectedFeature = null,
  onSelectFeature,
}: ContributionChartProps) {
  const [hoveredFeature, setHoveredFeature] = useState<string | null>(null)

  if (!Array.isArray(contributions) || contributions.length === 0) {
    return (
      <div className="pr-missing-contrib-notice" role="status">
        Feature contribution data was not included in this prediction payload. Only the overall model probability and classification can be displayed for this record.
      </div>
    )
  }

  const validItems = contributions.filter(
    (item) => item && item.feature && Number.isFinite(Number(item.contribution))
  )

  if (validItems.length === 0) {
    return (
      <div className="pr-missing-contrib-notice" role="status">
        Feature contribution values were malformed or unavailable in this response.
      </div>
    )
  }

  const maxAbs = validItems.reduce(
    (acc, item) => Math.max(acc, Math.abs(Number(item.contribution || 0))),
    0
  )

  const scaleBound = Math.max(1.0, Math.ceil(maxAbs * 2) / 2)
  const halfBound = scaleBound / 2
  const isPartial = validItems.length < 11

  return (
    <div className="pr-diverging-chart" role="list" aria-label="Feature contributions log-odds bar chart">
      {isPartial && (
        <div className="pr-partial-contrib-notice" role="status">
          Showing {validItems.length} of 11 expected model features included in this prediction payload. Missing features are omitted rather than estimated.
        </div>
      )}

      <div className="pr-chart-axis-header" aria-hidden="true">
        <span>Feature &amp; Patient Value</span>
        <div className="pr-axis-labels">
          <span>&larr; Decreased Log-Odds</span>
          <span>0.00</span>
          <span>Increased Log-Odds &rarr;</span>
        </div>
        <span className="pr-axis-right-hdr">Logit Impact</span>
      </div>

      <div className="pr-chart-grid-header" aria-hidden="true">
        <span>Select any factor row to inspect</span>
        <div className="pr-scale-ticks">
          <span>-{scaleBound.toFixed(1)}</span>
          <span>-{halfBound.toFixed(1)}</span>
          <span>0.00</span>
          <span>+{halfBound.toFixed(1)}</span>
          <span>+{scaleBound.toFixed(1)}</span>
        </div>
        <span />
      </div>

      {validItems.map((item, idx) => {
        const contrib = Number(item.contribution || 0)
        const isPos = contrib > 1e-9
        const isNeg = contrib < -1e-9
        const ratio = scaleBound > 0 ? Math.min(1, Math.abs(contrib) / scaleBound) : 0
        const halfBarPct = Math.max(ratio * 49.5, Math.abs(contrib) > 0.003 ? 2.2 : 0)
        const isHovered = hoveredFeature === item.feature
        const isSelected = selectedFeature === item.feature

        const accessibleSummary = `#${idx + 1} ${item.label}, patient value ${item.display_value}: ${
          isPos ? 'increased' : isNeg ? 'decreased' : 'minimally shifted'
        } linear Logistic Regression log-odds by ${contrib >= 0 ? '+' : ''}${contrib.toFixed(3)}. Press Enter or click to inspect details.`

        return (
          <div key={item.feature} role="listitem">
            <button
              type="button"
              className={`pr-chart-row pr-chart-row-btn${isSelected ? ' is-selected' : ''}`}
              onClick={() => onSelectFeature && onSelectFeature(item.feature)}
              onMouseEnter={() => setHoveredFeature(item.feature)}
              onMouseLeave={() => setHoveredFeature(null)}
              onFocus={() => setHoveredFeature(item.feature)}
              onBlur={() => setHoveredFeature(null)}
              aria-pressed={isSelected}
              aria-label={accessibleSummary}
            >
              <div className="pr-chart-feature-col">
                <span className="pr-chart-rank np-tabular">#{idx + 1}</span>
                <div className="pr-chart-feature-info">
                  <span className="pr-chart-feature-name">{item.label}</span>
                  <span className="pr-chart-patient-val np-tabular">{item.display_value}</span>
                </div>
              </div>

              <div className="pr-chart-track-col" aria-hidden="true">
                <div className="pr-chart-diverging-track">
                  <div className="pr-chart-ref-lines">
                    <span className="pr-chart-ref-line" />
                    <span className="pr-chart-ref-line" />
                  </div>
                  <div className="pr-chart-zero-line" />
                  {isNeg && (
                    <motion.div
                      className="pr-chart-bar bar-negative"
                      initial={{ width: 0 }}
                      animate={{ width: `${halfBarPct}%` }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.03, 0.25), ease: [0.22, 1, 0.36, 1] }}
                      style={{ right: '50%' }}
                    />
                  )}
                  {isPos && (
                    <motion.div
                      className="pr-chart-bar bar-positive"
                      initial={{ width: 0 }}
                      animate={{ width: `${halfBarPct}%` }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.03, 0.25), ease: [0.22, 1, 0.36, 1] }}
                      style={{ left: '50%' }}
                    />
                  )}
                </div>
              </div>

              <div className="pr-chart-impact-col">
                <span className={`pr-impact-val np-tabular ${isPos ? 'is-pos' : isNeg ? 'is-neg' : 'is-neutral'}`}>
                  {contrib >= 0 ? '+' : ''}
                  {contrib.toFixed(3)}
                </span>
                <span className="pr-impact-dir">
                  {isPos ? 'Increased (+)' : isNeg ? 'Decreased (-)' : 'Near 0.00'}
                </span>
              </div>

              {(isHovered || isSelected) && (
                <div className="pr-chart-row-tooltip np-tabular">
                  {item.label}: <strong>{item.display_value}</strong>
                  {item.standardized_value !== undefined && Number.isFinite(Number(item.standardized_value)) && (
                    <span> &bull; Standardized z = {Number(item.standardized_value).toFixed(3)}</span>
                  )}
                  {item.coefficient !== undefined && Number.isFinite(Number(item.coefficient)) && (
                    <span> &bull; Weight &beta; = {Number(item.coefficient).toFixed(3)}</span>
                  )}
                  <span> &bull; {isSelected ? 'Selected below' : 'Select to inspect'}</span>
                </div>
              )}
            </button>
          </div>
        )
      })}
    </div>
  )
}

export const FeatureImpactChart = ContributionChart
