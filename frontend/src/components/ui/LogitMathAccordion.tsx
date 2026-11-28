import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Calculator, ChevronDown } from 'lucide-react'
import type { FeatureContribution } from '../../types/clinical.ts'

export interface LogitMathAccordionProps {
  baselineIntercept?: number | null
  logit?: number | null
  probability?: number | null
  contributions?: FeatureContribution[]
}

/**
 * LogitMathAccordion
 * ==================
 * Collapsible ("collapsed by default") Model Calculation drawer displaying verified
 * Logistic Regression calculation steps when numerical identity checks hold:
 *   Logit = baseline_intercept + sum_i(contribution_i)
 *   Probability = 1 / (1 + exp(-Logit))
 */
export default function LogitMathAccordion({
  baselineIntercept,
  logit,
  probability,
  contributions = [],
}: LogitMathAccordionProps) {
  const [open, setOpen] = useState(false)

  const hasBaseline = baselineIntercept !== undefined && baselineIntercept !== null && Number.isFinite(Number(baselineIntercept))
  const hasLogit = logit !== undefined && logit !== null && Number.isFinite(Number(logit))
  const hasContribs = Array.isArray(contributions) && contributions.length > 0

  if (!hasContribs && !hasBaseline && !hasLogit) {
    return null
  }

  if (!hasBaseline || !hasLogit || !hasContribs) {
    return (
      <div className="pr-math-accordion pr-no-print" role="note">
        <div className="pr-math-unavailable">
          <Calculator size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} aria-hidden="true" />
          <span>
            Detailed logit step-by-step verification is unavailable for this record because baseline intercept, logit score, or complete feature contributions were not returned.
          </span>
        </div>
      </div>
    )
  }

  const interceptNum = Number(baselineIntercept)
  const contribSumRaw = contributions.reduce((acc, item) => acc + Number(item.contribution || 0), 0)
  const reconstructedLogit = interceptNum + contribSumRaw
  const backendLogit = Number(logit)
  const sigmoidProb = 1 / (1 + Math.exp(-reconstructedLogit))
  const sigmoidProbPct = sigmoidProb * 100
  const reportedProb = Number(probability || 0)
  const reportedPct = reportedProb * 100

  const logitDiff = Math.abs(reconstructedLogit - backendLogit)
  const probDiff = Math.abs(sigmoidProb - reportedProb)
  const mathVerified = logitDiff <= 0.005 && probDiff <= 0.005

  return (
    <div className="pr-math-accordion">
      <button
        type="button"
        className="pr-math-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
          <Calculator size={16} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} aria-hidden="true" />
          <span>Inspect Logit Math</span>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontWeight: 500 }}>
            How the Model Reached This Estimate
          </span>
          <span className="np-code-chip np-tabular" style={{ fontSize: '0.74rem', fontWeight: 600 }}>
            Logit = {backendLogit.toFixed(4)} &rarr; {reportedPct.toFixed(1)}%
          </span>
        </span>
        <ChevronDown
          size={16}
          style={{
            color: 'var(--text-secondary)',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 180ms ease',
            flexShrink: 0,
          }}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div className="pr-math-body">
              <div className="pr-math-formula-box np-tabular">
                <div>
                  <strong>Linear Log-Odds Equation:</strong>{' '}
                  <code>Logit = Intercept + Sum(Contribution_i)</code>
                  {' = '}
                  <code>{interceptNum.toFixed(4)}</code> + (<code>{contribSumRaw >= 0 ? '+' : ''}{contribSumRaw.toFixed(4)}</code>) ={' '}
                  <strong>{reconstructedLogit.toFixed(4)}</strong>
                </div>
                <div>
                  <strong>Logistic Sigmoid Transform:</strong>{' '}
                  <code>Probability = 1 / (1 + exp(-Logit))</code>
                  {' = '}
                  <code>{sigmoidProb.toFixed(4)}</code> ({sigmoidProbPct.toFixed(2)}%)
                </div>
                {!mathVerified && (
                  <div style={{ color: 'var(--risk-moderate)', marginTop: '0.25rem' }}>
                    Note: Exact numerical equality check exceeded rounding tolerance (|&Delta; logit| = {logitDiff.toFixed(4)}, |&Delta; p| = {probDiff.toFixed(4)}). Values shown verbatim from model response.
                  </div>
                )}
              </div>

              <div className="pr-math-summary-row">
                <div className="pr-math-chip np-tabular">
                  Baseline Intercept: <strong className="font-mono">{interceptNum.toFixed(6)}</strong>
                </div>
                <div className="pr-math-chip np-tabular">
                  Sum of {contributions.length} Contributions:{' '}
                  <strong className="font-mono">
                    {contribSumRaw >= 0 ? '+' : ''}
                    {contribSumRaw.toFixed(6)}
                  </strong>
                </div>
                <div className="pr-math-chip np-tabular">
                  Reconstructed Logit:{' '}
                  <strong className="font-mono" style={{ color: 'var(--accent-cyan)' }}>
                    {reconstructedLogit.toFixed(6)}
                  </strong>
                </div>
                <div className="pr-math-chip np-tabular">
                  Pipeline Logit: <strong className="font-mono">{backendLogit.toFixed(6)}</strong>
                </div>
                <div className="pr-math-chip np-tabular">
                  Sigmoid &sigma;(z): <strong className="font-mono">{sigmoidProbPct.toFixed(2)}%</strong>
                </div>
              </div>

              <div className="np-table-wrap">
                <table className="np-table">
                  <thead>
                    <tr>
                      <th>Biomarker</th>
                      <th>Entered Value</th>
                      <th>Standardized (z)</th>
                      <th>LR Coefficient</th>
                      <th style={{ textAlign: 'right' }}>Contribution (z &times; &beta;)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contributions.map((c) => {
                      const val = Number(c.contribution || 0)
                      return (
                        <tr key={c.feature}>
                          <td style={{ fontWeight: 600 }}>{c.label}</td>
                          <td className="np-tabular">{c.display_value}</td>
                          <td className="np-tabular font-mono">
                            {c.standardized_value !== undefined ? Number(c.standardized_value).toFixed(4) : '—'}
                          </td>
                          <td className="np-tabular font-mono">
                            {c.coefficient !== undefined ? Number(c.coefficient).toFixed(4) : '—'}
                          </td>
                          <td
                            className="np-tabular font-mono"
                            style={{
                              textAlign: 'right',
                              fontWeight: 700,
                              color:
                                val > 1e-9
                                  ? 'var(--risk-high-text, var(--risk-high))'
                                  : val < -1e-9
                                    ? 'var(--risk-low)'
                                    : 'var(--text-muted)',
                            }}
                          >
                            {val >= 0 ? '+' : ''}
                            {val.toFixed(6)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
