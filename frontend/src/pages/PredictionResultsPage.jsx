import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  History,
  Info,
  Plus,
  Printer,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react'
import PatientSupportCard from '../components/PatientSupportCard.jsx'
import { persistPredictionAssessment } from '../services/assessmentStore.js'
import { getDoctorCacheScope, invalidateSwrResource } from '../utils/swrCache.js'
import { buildFeatureExplanation, formatCohortAverage } from '../utils/featureExplanations.js'
import {
  buildClinicalNoteText,
  generatePredictionReportPdf,
} from '../utils/generatePredictionReportPdf.js'
import {
  EmptyState,
  FeatureExplanationCard,
  FeatureImpactChart,
  LogitMathAccordion,
  PrimaryActionButton,
  ProbabilityRing,
  SecondaryButton,
  StatusBadge,
} from '../components/ui/index.js'

const ORDERED_INPUT_META = [
  { key: 'age', label: 'Age', unit: 'years', format: (v) => `${v} years` },
  { key: 'sex', label: 'Biological Sex', unit: '', format: (v) => (Number(v) === 1 ? 'Male (1)' : 'Female (0)') },
  { key: 'ejection_fraction', label: 'Ejection Fraction', unit: '%', format: (v) => `${v}%` },
  { key: 'serum_creatinine', label: 'Serum Creatinine', unit: 'mg/dL', format: (v) => `${v} mg/dL` },
  { key: 'serum_sodium', label: 'Serum Sodium', unit: 'mEq/L', format: (v) => `${v} mEq/L` },
  { key: 'platelets', label: 'Platelets', unit: 'cells/µL', format: (v) => `${Number(v).toLocaleString()} cells/µL` },
  { key: 'creatinine_phosphokinase', label: 'Creatinine Phosphokinase', unit: 'mcg/L', format: (v) => `${Number(v).toLocaleString()} mcg/L` },
  { key: 'anaemia', label: 'Anaemia', unit: '', format: (v) => (Number(v) === 1 ? 'Present (1)' : 'Absent (0)') },
  { key: 'diabetes', label: 'Diabetes', unit: '', format: (v) => (Number(v) === 1 ? 'Yes (1)' : 'No (0)') },
  { key: 'high_blood_pressure', label: 'High Blood Pressure', unit: '', format: (v) => (Number(v) === 1 ? 'Yes (1)' : 'No (0)') },
  { key: 'smoking', label: 'Smoking History', unit: '', format: (v) => (Number(v) === 1 ? 'Yes (1)' : 'No (0)') },
]

function resolveUiGrouping(probability) {
  const pct = probability * 100
  if (pct >= 50) {
    return {
      id: 'elevated',
      label: 'Elevated UI Grouping (>= 50%)',
      tone: 'danger',
      shortRange: '>= 50%',
      summary: 'Meets or exceeds the 0.50 Logistic Regression classification threshold.',
    }
  }
  if (pct >= 35) {
    return {
      id: 'moderate',
      label: 'Moderate UI Grouping (35–49%)',
      tone: 'warning',
      shortRange: '35–49%',
      summary: 'Below the 0.50 decision cutoff, positioned in the intermediate display band.',
    }
  }
  return {
    id: 'lower',
    label: 'Lower UI Grouping (< 35%)',
    tone: 'success',
    shortRange: '< 35%',
    summary: 'Below the 0.50 decision cutoff and within the lower visual display range.',
  }
}

export default function PredictionResultsPage({
  resultState,
  doctorUser,
  onUpdateResultState,
  onBackToForm,
  onNewAssessment,
  onBackToDashboard,
  onNavigateToAssessments,
  onNavigateToHistory,
}) {
  const [showAllExplanations, setShowAllExplanations] = useState(false)
  const [inputsExpanded, setInputsExpanded] = useState(false)
  const [selectedFeatureKey, setSelectedFeatureKey] = useState(null)
  const [highlightedFeature, setHighlightedFeature] = useState(null)
  const [copiedNote, setCopiedNote] = useState(false)
  const [exportError, setExportError] = useState('')
  const [retryingPersist, setRetryingPersist] = useState(false)
  const highlightTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
    }
  }, [])

  if (!resultState || !resultState.predictionResponse) {
    return (
      <div className="pr-page-container">
        <div className="pr-empty-card">
          <EmptyState
            title="No Prediction Result Loaded"
            description="Please complete the Patient Risk Assessment form and click Generate Prediction to review model estimates and factor contributions."
            actions={
              <PrimaryActionButton onClick={onNewAssessment}>
                Go to Patient Risk Assessment
              </PrimaryActionButton>
            }
          />
        </div>
      </div>
    )
  }

  const {
    predictionResponse: resp,
    patientInputs,
    patientRef,
    assessmentId,
    assessmentCode,
    predictionCode,
    persistenceStatus,
    persistenceError,
    displayTimestamp,
    draft,
  } = resultState

  const resolvedPatientRef = patientRef || resp.patient_reference_id || 'Unassigned'

  const handleRetryPersist = async () => {
    if (retryingPersist || !patientInputs || !resp) return
    setRetryingPersist(true)
    try {
      const persisted = await persistPredictionAssessment({
        patientInputs: {
          ...patientInputs,
          patient_reference_id: patientInputs.patient_reference_id || resolvedPatientRef,
        },
        predictionData: resp,
        existingRecordId: assessmentId || draft?.recordId || null,
      })
      invalidateSwrResource(getDoctorCacheScope(doctorUser))
      if (onUpdateResultState) {
        onUpdateResultState((prev) =>
          prev
            ? {
                ...prev,
                assessmentId: persisted.assessmentId,
                assessmentCode: persisted.assessmentCode,
                predictionCode: persisted.predictionCode,
                persistenceStatus: 'saved',
                persistenceError: null,
                draft: prev.draft
                  ? {
                      ...prev.draft,
                      recordId: persisted.assessmentId,
                      assessmentCode: persisted.assessmentCode,
                    }
                  : prev.draft,
              }
            : prev
        )
      }
    } catch (err) {
      if (onUpdateResultState) {
        onUpdateResultState((prev) =>
          prev
            ? {
                ...prev,
                persistenceStatus: 'failed',
                persistenceError:
                  err?.message ||
                  'Still unable to persist this prediction to the clinical database.',
              }
            : prev
        )
      }
    } finally {
      setRetryingPersist(false)
    }
  }
  const rawProb = Number(resp.predicted_probability ?? 0)
  const probability = Number.isFinite(rawProb) ? Math.max(0, Math.min(1, rawProb)) : 0
  const threshold = Number.isFinite(Number(resp.threshold)) ? Number(resp.threshold) : 0.5
  const predictedClass = Number(resp.predicted_class ?? (probability >= threshold ? 1 : 0))
  const isElevated = predictedClass === 1 || probability >= threshold
  const uiGrouping = resolveUiGrouping(probability)

  const contributions = Array.isArray(resp.feature_contributions)
    ? resp.feature_contributions
    : []

  const activeFeatureKey =
    selectedFeatureKey && contributions.some((c) => c.feature === selectedFeatureKey)
      ? selectedFeatureKey
      : contributions[0]?.feature ?? null

  const activeFeatureItem =
    contributions.find((c) => c.feature === activeFeatureKey) || null
  const activeFeatureRank = activeFeatureItem
    ? contributions.findIndex((c) => c.feature === activeFeatureItem.feature)
    : -1
  const activeExplanation = activeFeatureItem
    ? buildFeatureExplanation(activeFeatureItem)
    : null
  const activeCohortAvg = activeFeatureItem
    ? formatCohortAverage(activeFeatureItem)
    : null

  const visibleExplanations = showAllExplanations
    ? contributions
    : contributions.slice(0, 6)

  const positiveCount = contributions.filter((c) => Number(c.contribution) > 1e-9).length
  const negativeCount = contributions.filter((c) => Number(c.contribution) < -1e-9).length

  const formattedTime =
    displayTimestamp ||
    (resp.prediction_timestamp
      ? new Date(resp.prediction_timestamp).toLocaleString([], {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      : new Date().toLocaleString())

  const scrollToExplanationCard = (featureKey) => {
    if (!featureKey) return
    const targetIdx = contributions.findIndex((c) => c.feature === featureKey)
    if (targetIdx >= 6 && !showAllExplanations) {
      setShowAllExplanations(true)
    }

    setHighlightedFeature(featureKey)
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedFeature(null)
    }, 2200)

    if (typeof document !== 'undefined') {
      const scrollTarget = () => {
        const el = document.getElementById(`exp-card-${featureKey}`)
        if (!el) return
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
        el.focus?.({ preventScroll: true })
      }
      setTimeout(scrollTarget, targetIdx >= 6 && !showAllExplanations ? 60 : 10)
    }
  }

  const handleSelectFeatureFromChart = (featureKey) => {
    if (!featureKey) return
    setSelectedFeatureKey(featureKey)
  }

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print()
    }
  }

  const handleExportPdf = () => {
    try {
      setExportError('')
      generatePredictionReportPdf({
        patientRef: resolvedPatientRef,
        assessmentCode,
        predictionCode,
        formattedTime,
        probability,
        threshold,
        predictedClass,
        predictedLabel: resp.predicted_label,
        contributions,
        patientInputs,
        baselineIntercept: resp.baseline_intercept,
        logit: resp.logit,
      })
    } catch (err) {
      setExportError(err?.message || 'Unable to generate PDF report in this browser.')
    }
  }

  const handleCopyClinicalNote = async () => {
    const note = buildClinicalNoteText({
      patientRef: resolvedPatientRef,
      assessmentCode,
      predictionCode,
      formattedTime,
      probability,
      threshold,
      predictedClass,
      predictedLabel: resp.predicted_label,
      contributions,
      baselineIntercept: resp.baseline_intercept,
      logit: resp.logit,
    })

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(note)
      } else if (typeof document !== 'undefined') {
        const ta = document.createElement('textarea')
        ta.value = note
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopiedNote(true)
      setTimeout(() => setCopiedNote(false), 2200)
    } catch {
      setExportError('Clipboard access was denied by the browser.')
    }
  }

  const markerLeftPct = Math.max(2, Math.min(98, probability * 100))

  return (
    <div className="pr-page-container">
      {/* Compact Metadata & Action Toolbar */}
      <div className="pr-compact-toolbar">
        <div className="pr-toolbar-left">
          <nav className="pr-breadcrumbs pr-no-print" aria-label="Breadcrumb">
            <button
              type="button"
              className="pr-crumb-link"
              onClick={onBackToDashboard}
            >
              Dashboard
            </button>
            <span className="pr-crumb-sep" aria-hidden="true">/</span>
            <button
              type="button"
              className="pr-crumb-link"
              onClick={onNavigateToAssessments || onBackToForm}
            >
              Assessments
            </button>
            <span className="pr-crumb-sep" aria-hidden="true">/</span>
            <span className="pr-crumb-current np-tabular">{resolvedPatientRef}</span>
          </nav>

          <div className="pr-meta-inline np-tabular">
            <span>Patient Ref: <strong className="font-mono">{resolvedPatientRef}</strong></span>
            {assessmentCode && <span>&bull; Assessment: <strong className="font-mono">{assessmentCode}</strong></span>}
            {predictionCode && <span>&bull; Record: <strong className="font-mono">{predictionCode}</strong></span>}
            <span>&bull; Evaluated: <strong className="font-mono">{formattedTime}</strong></span>
          </div>
        </div>

        <div className="pr-toolbar-actions pr-no-print">
          <SecondaryButton size="sm" onClick={handlePrint}>
            <Printer size={14} aria-hidden="true" />
            <span>Print</span>
          </SecondaryButton>

          <SecondaryButton size="sm" onClick={handleCopyClinicalNote}>
            {copiedNote ? <Check size={14} style={{ color: 'var(--risk-low)' }} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copiedNote ? 'Copied Note' : 'Copy Clinical Note'}</span>
          </SecondaryButton>

          <SecondaryButton size="sm" onClick={handleExportPdf}>
            <Download size={14} aria-hidden="true" />
            <span>Export PDF Report</span>
          </SecondaryButton>
        </div>
      </div>

      {exportError && (
        <div className="alert-banner warning pr-no-print" role="alert">
          <span>{exportError}</span>
        </div>
      )}

      {persistenceStatus === 'failed' && (
        <div
          className="alert-banner warning pr-no-print"
          role="alert"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={16} aria-hidden="true" />
            <span>
              {persistenceError ||
                'Prediction result was calculated, but saving to the patient registry failed. Retry saving without re-running inference.'}
            </span>
          </div>
          <SecondaryButton
            size="sm"
            onClick={handleRetryPersist}
            disabled={retryingPersist}
          >
            <RefreshCw size={14} className={retryingPersist ? 'np-btn-spinner' : ''} aria-hidden="true" />
            <span>{retryingPersist ? 'Saving...' : 'Retry Save to Registry'}</span>
          </SecondaryButton>
        </div>
      )}

      {/* SECTION A — Main Prediction Result & Threshold Interpretation */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        className="pr-hero-card"
        aria-label="Main Prediction Result"
      >
        <div className="pr-hero-grid">
          <div className="pr-hero-gauge-col">
            <ProbabilityRing
              probability={probability}
              threshold={threshold}
              classificationLabel={isElevated ? 'Elevated Tier' : 'Lower Tier'}
            />
            <span className="pr-threshold-caption np-tabular">
              Model Decision Threshold: {(threshold * 100).toFixed(0)}% ({threshold.toFixed(2)})
            </span>
          </div>

          <div className="pr-hero-details-col">
            <div className="pr-hero-eyebrow">
              {resp.model || 'Logistic Regression'} Cohort Estimate &bull; Educational Prototype
            </div>
            <h2 className="pr-hero-heading">
              Model-Estimated Probability:{' '}
              <span className={`np-tabular ${isElevated ? 'pr-text-elevated' : 'pr-text-lower'}`}>
                {(probability * 100).toFixed(1)}%
              </span>
            </h2>

            <div className={`pr-classification-badge ${isElevated ? 'badge-elevated' : 'badge-lower'}`}>
              {isElevated ? (
                <ArrowUpRight size={17} style={{ color: 'var(--risk-high)', flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
              ) : (
                <ArrowDownRight size={17} style={{ color: 'var(--risk-low)', flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
              )}
              <div>
                <div className="pr-badge-title">
                  {isElevated
                    ? 'At or Above 0.50 Model Cutoff'
                    : 'Below 0.50 Model Cutoff'}
                  {' '}({resp.predicted_label || (isElevated ? 'Elevated Risk Estimate' : 'Lower Risk Estimate')})
                </div>
                <div className="pr-badge-sub np-tabular">
                  Binary classification at {threshold.toFixed(2)} cutoff: <strong>Class {predictedClass}</strong> &bull; Statistical estimate only, not a medical diagnosis or prognosis.
                </div>
              </div>
            </div>

            {/* Threshold vs Interface Visual Grouping Panel */}
            <div className="pr-threshold-panel" aria-label="Decision threshold and visual grouping scale">
              <div className="pr-threshold-panel-top">
                <span className="pr-threshold-panel-title">Threshold &amp; Interface Display Scale</span>
                <StatusBadge tone={uiGrouping.tone} size="sm">
                  {uiGrouping.label}
                </StatusBadge>
              </div>

              <div className="pr-threshold-ruler" role="img" aria-label={`Estimated probability ${(probability * 100).toFixed(1)}% relative to the 50% decision threshold and interface groupings`}>
                <div className="pr-ruler-segments">
                  <div className="pr-ruler-seg seg-low">
                    <span>&lt;35% Lower UI</span>
                  </div>
                  <div className="pr-ruler-seg seg-mod">
                    <span>35–49% Moderate UI</span>
                  </div>
                  <div className="pr-ruler-seg seg-high">
                    <span>&ge;50% Elevated UI</span>
                  </div>
                </div>
                <div className="pr-ruler-cutoff" style={{ left: `${threshold * 100}%` }} title={`Decision Threshold ${threshold.toFixed(2)}`}>
                  <span className="pr-ruler-cutoff-tag np-tabular">{(threshold * 100).toFixed(0)}% cutoff</span>
                </div>
                <div className="pr-ruler-marker" style={{ left: `${markerLeftPct}%` }}>
                  <span className="pr-ruler-marker-dot" />
                </div>
              </div>

              <p className="pr-threshold-disclosure">
                <strong>Scale distinction:</strong> The <strong>{threshold.toFixed(2)} ({(threshold * 100).toFixed(0)}%)</strong> line is the model&rsquo;s fixed binary classification threshold. The three display bands (&lt;35%, 35–49%, &ge;50%) are <strong>interface groupings for readability only</strong>—not externally validated clinical risk categories.
              </p>
            </div>

            <div className="pr-hero-metrics-strip">
              <div className="pr-mini-stat">
                <span className="pr-mini-label">Predicted Class</span>
                <span className="pr-mini-val np-tabular font-mono">
                  Class {predictedClass} ({predictedClass === 1 ? '>= 0.50' : '< 0.50'})
                </span>
              </div>
              <div className="pr-mini-stat">
                <span className="pr-mini-label">Log-Odds Upward Drivers</span>
                <span className="pr-mini-val pr-text-elevated np-tabular font-mono">
                  {positiveCount} of {contributions.length}
                </span>
              </div>
              <div className="pr-mini-stat">
                <span className="pr-mini-label">Log-Odds Downward Drivers</span>
                <span className="pr-mini-val pr-text-lower np-tabular font-mono">
                  {negativeCount} of {contributions.length}
                </span>
              </div>
            </div>

            <div className="pr-disclaimer-banner" role="note">
              <Info size={17} strokeWidth={2} style={{ color: 'var(--accent-cyan)', flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
              <p>
                This result is generated by an educational machine-learning prototype. It represents a cohort-derived statistical estimate—not a diagnosis, certainty, or replacement for professional medical judgment.
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* SECTION B — Patient-Specific Feature Contributions, Focused Inspector & Collapsible Logit Math */}
      <section className="pr-section-card" aria-label="Factors Influencing This Prediction">
        <div className="pr-section-header">
          <div>
            <h2 className="pr-section-title">Factors Influencing This Prediction</h2>
            <p className="pr-section-subtitle">
              Linear log-odds contributions around the 0.00 baseline, ordered by absolute weight. Select any bar to inspect details.
            </p>
          </div>
          <div className="pr-chart-legend" aria-label="Contribution Direction Legend">
            <span className="pr-legend-item">
              <span className="pr-legend-swatch swatch-neg" aria-hidden="true" />
              <span>Decreased log-odds (&darr;)</span>
            </span>
            <span className="pr-legend-item">
              <span className="pr-legend-swatch swatch-pos" aria-hidden="true" />
              <span>Increased log-odds (&uarr;)</span>
            </span>
          </div>
        </div>

        <p className="pr-interpretation-note">
          Positive bars push this patient&rsquo;s linear score upward from the training baseline; negative bars shift it downward. Values are signed log-odds units (<em>not</em> probability percentages) and indicate statistical association, not causation.
        </p>

        <FeatureImpactChart
          contributions={contributions}
          selectedFeature={activeFeatureKey}
          onSelectFeature={handleSelectFeatureFromChart}
        />

        {/* Interactive Selected Factor Inspector */}
        {activeFeatureItem && activeExplanation && (
          <div className="pr-focused-inspector" aria-live="polite" aria-label="Selected Feature Inspector">
            <div className="pr-inspector-head">
              <div className="pr-inspector-title-group">
                <SlidersHorizontal size={16} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} aria-hidden="true" />
                <div>
                  <span className="pr-inspector-kicker">Focused Factor Breakdown &bull; Rank #{activeFeatureRank + 1}</span>
                  <h3 className="pr-inspector-title">{activeFeatureItem.label}</h3>
                </div>
              </div>
              <div className="pr-inspector-actions pr-no-print">
                {(activeFeatureItem.modifiable === false || activeFeatureItem.feature === 'age' || activeFeatureItem.feature === 'sex') && (
                  <span className="pr-modifiable-pill">Non-modifiable context</span>
                )}
                <SecondaryButton size="sm" onClick={() => scrollToExplanationCard(activeFeatureItem.feature)}>
                  Jump to Full Card
                </SecondaryButton>
              </div>
            </div>

            <div className="pr-inspector-metrics np-tabular">
              <div className="pr-inspector-chip">
                <span className="pr-mini-label">Patient Value</span>
                <strong className="font-mono">{activeFeatureItem.display_value}</strong>
              </div>
              {activeCohortAvg && (
                <div className="pr-inspector-chip">
                  <span className="pr-mini-label">Cohort Average</span>
                  <strong className="font-mono" style={{ color: 'var(--accent-cyan)' }}>{activeCohortAvg}</strong>
                </div>
              )}
              <div className="pr-inspector-chip">
                <span className="pr-mini-label">Logit Contribution</span>
                <strong
                  className="font-mono"
                  style={{
                    color:
                      Number(activeFeatureItem.contribution) > 1e-9
                        ? 'var(--risk-high)'
                        : Number(activeFeatureItem.contribution) < -1e-9
                          ? 'var(--risk-low)'
                          : 'var(--text-primary)',
                  }}
                >
                  {activeExplanation.signedContrib} ({activeExplanation.directionSummary})
                </strong>
              </div>
              {activeFeatureItem.standardized_value !== undefined && (
                <div className="pr-inspector-chip">
                  <span className="pr-mini-label">Standardized (z)</span>
                  <strong className="font-mono">{Number(activeFeatureItem.standardized_value).toFixed(3)}</strong>
                </div>
              )}
            </div>

            <p className="pr-inspector-copy">{activeExplanation.whyItMatters}</p>
          </div>
        )}

        <LogitMathAccordion
          baselineIntercept={resp.baseline_intercept}
          logit={resp.logit}
          probability={probability}
          contributions={contributions}
        />
      </section>

      {/* SECTION C — Scannable Feature Explanation Cards */}
      {contributions.length > 0 && (
        <section className="pr-section-card" aria-label="Feature-wise Explanations and Clinical Review">
          <div className="pr-section-header">
            <div>
              <h2 className="pr-section-title">Feature-Wise Explanations &amp; Clinical Review</h2>
              <p className="pr-section-subtitle">
                Ordered from highest to lowest contribution magnitude for this assessment. Prompts below are general, non-prescriptive review guides.
              </p>
            </div>
            {contributions.length > 6 && (
              <SecondaryButton
                size="sm"
                className="pr-no-print"
                onClick={() => setShowAllExplanations((prev) => !prev)}
              >
                {showAllExplanations
                  ? 'Show Top 6 Influential Factors'
                  : `Show All ${contributions.length} Factors`}
              </SecondaryButton>
            )}
          </div>

          <div className="pr-explanations-grid">
            {visibleExplanations.map((item, idx) => (
              <FeatureExplanationCard
                key={item.feature}
                item={item}
                rankIndex={idx}
                isHighlighted={highlightedFeature === item.feature}
                isSelected={activeFeatureKey === item.feature}
              />
            ))}
          </div>
        </section>
      )}

      {/* Supportive Educational Communication Points */}
      <PatientSupportCard probability={probability} />

      {/* Collapsible Patient Input Summary */}
      <section className="pr-section-card" aria-label="Patient Input Summary">
        <button
          type="button"
          className="pr-collapse-header"
          onClick={() => setInputsExpanded((prev) => !prev)}
          aria-expanded={inputsExpanded}
        >
          <div>
            <h2 className="pr-section-title">Patient Input Summary (11 Features Used)</h2>
            <p className="pr-section-subtitle">
              {inputsExpanded
                ? 'Click to collapse the entered biomarker profile'
                : 'Click to inspect all 11 entered patient values transmitted for this calculation'}
            </p>
          </div>
          <span className="pr-collapse-pill pr-no-print" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>{inputsExpanded ? 'Hide Inputs' : 'View All 11 Inputs'}</span>
            {inputsExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </span>
        </button>

        {inputsExpanded && patientInputs && (
          <div className="pr-inputs-summary-grid">
            {ORDERED_INPUT_META.map((meta) => (
              <div key={meta.key} className="pr-summary-cell">
                <span className="pr-summary-label">{meta.label}</span>
                <span className="pr-summary-val np-tabular font-mono">
                  {patientInputs[meta.key] !== undefined && patientInputs[meta.key] !== null
                    ? meta.format(patientInputs[meta.key])
                    : '—'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Clinical Safety, Cohort Limitations & Workflow Navigation */}
      <section className="pr-footer-card" aria-label="Model Methodology, Clinical Limitations and Navigation">
        <div className="pr-safety-banner-grid">
          <div className="pr-safety-item">
            <div className="pr-model-note">
              <StatusBadge tone="cyan" size="sm">
                Logistic Regression Pipeline
              </StatusBadge>
              <p>
                This assessment uses a Logistic Regression model trained on the retrospective UCI Heart Failure cohort (N = 299 records; 11 baseline variables with post-baseline follow-up time excluded). The feature contribution chart explains how the entered patient values influenced this particular model output.
              </p>
            </div>
          </div>

          <div className="pr-safety-item pr-safety-warning">
            <div className="pr-safety-head">
              <ShieldAlert size={16} style={{ color: 'var(--risk-moderate)', flexShrink: 0 }} aria-hidden="true" />
              <strong>Clinical Safety &amp; Validation Boundaries</strong>
            </div>
            <p className="pr-safety-copy">
              Not externally validated for prospective diagnosis, triage, medication titration, or hospital discharge decisions. Do not attempt to modify individual lab inputs to target a lower output score; all clinical decisions rest strictly with the treating physician.
            </p>
          </div>
        </div>

        <div className="pr-nav-buttons pr-no-print">
          <SecondaryButton onClick={onBackToForm}>
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to Patient Form</span>
          </SecondaryButton>
          {onNavigateToHistory && (
            <SecondaryButton onClick={onNavigateToHistory}>
              <History size={15} aria-hidden="true" />
              <span>View History</span>
            </SecondaryButton>
          )}
          <PrimaryActionButton onClick={onNewAssessment}>
            <Plus size={15} aria-hidden="true" />
            <span>New Assessment</span>
          </PrimaryActionButton>
        </div>
      </section>
    </div>
  )
}
