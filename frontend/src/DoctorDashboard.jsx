import React, { useRef, useState, lazy, Suspense } from 'react'
import { motion } from 'motion/react'
import { AlertTriangle, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react'
import { persistPredictionAssessment } from './services/assessmentStore.js'
import ThemeToggle from './components/ThemeToggle.jsx'
import DoctorAvatar from './components/DoctorAvatar.jsx'
import { getPredictionCandidateUrls, refreshAccessToken } from './apiConfig.js'
import { safeParseResponse, parseApiError, extractFieldErrors } from './utils/apiErrorHelper.js'
import { getDoctorCacheScope, invalidateSwrResource } from './utils/swrCache.js'
import { countValidatedBiomarkers, evaluateReferenceRange } from './utils/biomarkerMetadata.js'
import {
  AssessmentStickyFooter,
  BiomarkerInput,
  ConfirmDialog,
  ErrorState,
  LoadingState,
  SecondaryButton,
  SegmentedClinicalToggle,
  StatusBadge,
} from './components/ui/index.js'

const DoctorProfilePhotoModal = lazy(() => import('./components/DoctorProfilePhotoModal.jsx'))

const BLANK_FORM_STATE = {
  age: '',
  anaemia: null,
  creatinine_phosphokinase: '',
  diabetes: null,
  ejection_fraction: '',
  high_blood_pressure: null,
  platelets: '',
  serum_creatinine: '',
  serum_sodium: '',
  sex: null,
  smoking: null,
}

const SAMPLE_PROFILES = {
  moderate: {
    patientRef: 'PT-2026-042',
    formData: {
      age: '68',
      anaemia: 1,
      creatinine_phosphokinase: '582',
      diabetes: 0,
      ejection_fraction: '30',
      high_blood_pressure: 1,
      platelets: '245000',
      serum_creatinine: '1.9',
      serum_sodium: '132',
      sex: 1,
      smoking: 0,
    },
  },
  low: {
    patientRef: 'PT-2026-LOW-01',
    formData: {
      age: '48',
      anaemia: 0,
      creatinine_phosphokinase: '150',
      diabetes: 0,
      ejection_fraction: '55',
      high_blood_pressure: 0,
      platelets: '270000',
      serum_creatinine: '0.9',
      serum_sodium: '140',
      sex: 0,
      smoking: 0,
    },
  },
  high: {
    patientRef: 'PT-2026-HIGH-02',
    formData: {
      age: '78',
      anaemia: 1,
      creatinine_phosphokinase: '780',
      diabetes: 1,
      ejection_fraction: '20',
      high_blood_pressure: 1,
      platelets: '190000',
      serum_creatinine: '2.7',
      serum_sodium: '129',
      sex: 1,
      smoking: 1,
    },
  },
}

const NUMERIC_RULES = {
  age: [1, 120, 'Enter a valid age between 1 and 120 years.'],
  ejection_fraction: [1, 100, 'Enter ejection fraction between 1% and 100%.'],
  serum_creatinine: [0.1, 25, 'Enter serum creatinine between 0.1 and 25 mg/dL.'],
  serum_sodium: [50, 200, 'Enter serum sodium between 50 and 200 mEq/L.'],
  platelets: [1, 1500000, 'Enter a valid platelet count (1–1,500,000 cells/µL).'],
  creatinine_phosphokinase: [1, 10000, 'Enter a valid CPK concentration (1–10,000 mcg/L).'],
}

const BINARY_RULES = {
  sex: 'Please select biological sex.',
  anaemia: 'Please select anaemia status.',
  diabetes: 'Please select diabetes status.',
  high_blood_pressure: 'Please select high blood pressure status.',
  smoking: 'Please select smoking history status.',
}

const FIELD_DOM_IDS = {
  patientRef: 'param-patient-ref',
  age: 'param-age',
  ejection_fraction: 'param-ef',
  serum_creatinine: 'param-creatinine',
  serum_sodium: 'param-sodium',
  platelets: 'param-platelets',
  creatinine_phosphokinase: 'param-cpk',
}

function validateSingleField(field, rawValue) {
  if (field === 'patientRef') {
    const trimmed = String(rawValue ?? '').trim()
    return trimmed ? null : 'Patient Reference ID is required (e.g. PT-2026-001).'
  }
  if (NUMERIC_RULES[field]) {
    const [min, max, message] = NUMERIC_RULES[field]
    const rawStr = String(rawValue ?? '').trim()
    const parsed = Number(rawStr)
    if (rawStr === '' || !Number.isFinite(parsed) || parsed < min || parsed > max) {
      return message
    }
    return null
  }
  if (BINARY_RULES[field]) {
    return rawValue === 0 || rawValue === 1 ? null : BINARY_RULES[field]
  }
  return null
}

function buildInitialState(initialRecord, initialDraft) {
  if (initialDraft?.formData) {
    return {
      patientRef: initialDraft.patientRef || '',
      formData: { ...BLANK_FORM_STATE, ...initialDraft.formData },
    }
  }
  if (initialRecord) {
    return {
      patientRef: initialRecord.patientReferenceId || '',
      formData: {
        age: initialRecord.age !== undefined && initialRecord.age !== null ? String(initialRecord.age) : '',
        anaemia: initialRecord.anaemia !== undefined && initialRecord.anaemia !== null ? Number(initialRecord.anaemia) : null,
        creatinine_phosphokinase:
          initialRecord.creatinine_phosphokinase !== undefined && initialRecord.creatinine_phosphokinase !== null
            ? String(initialRecord.creatinine_phosphokinase)
            : '',
        diabetes: initialRecord.diabetes !== undefined && initialRecord.diabetes !== null ? Number(initialRecord.diabetes) : null,
        ejection_fraction:
          initialRecord.ejection_fraction !== undefined && initialRecord.ejection_fraction !== null
            ? String(initialRecord.ejection_fraction)
            : '',
        high_blood_pressure:
          initialRecord.high_blood_pressure !== undefined && initialRecord.high_blood_pressure !== null
            ? Number(initialRecord.high_blood_pressure)
            : null,
        platelets: initialRecord.platelets !== undefined && initialRecord.platelets !== null ? String(initialRecord.platelets) : '',
        serum_creatinine:
          initialRecord.serum_creatinine !== undefined && initialRecord.serum_creatinine !== null
            ? String(initialRecord.serum_creatinine)
            : '',
        serum_sodium:
          initialRecord.serum_sodium !== undefined && initialRecord.serum_sodium !== null
            ? String(initialRecord.serum_sodium)
            : '',
        sex: initialRecord.sex !== undefined && initialRecord.sex !== null ? Number(initialRecord.sex) : null,
        smoking: initialRecord.smoking !== undefined && initialRecord.smoking !== null ? Number(initialRecord.smoking) : null,
      },
    }
  }
  return {
    patientRef: '',
    formData: { ...BLANK_FORM_STATE },
  }
}

export default function DoctorDashboard({
  doctorUser,
  onLogout,
  embedded = false,
  initialRecord = null,
  initialDraft = null,
  onPredictionSuccess,
  onUpdateDoctorUser,
}) {
  const initialState = buildInitialState(initialRecord, initialDraft)

  const [formData, setFormData] = useState(initialState.formData)
  const [patientRef, setPatientRef] = useState(initialState.patientRef)
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [showPhotoModal, setShowPhotoModal] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)

  // Synchronous ref prevents rapid double-click / double-Enter duplicate POST /predict calls
  const submittingRef = useRef(false)

  const cleanDoctorName = (doctorUser?.name || 'Doctor')
    .replace(/^Dr\.\s*Dr\.\s*/i, 'Dr. ')
    .replace(/^Dr\.\s*Dr\b/i, 'Dr. ')
  const cleanRole = doctorUser?.role || 'Attending Physician'

  const avatarInitials =
    doctorUser?.avatarInitials ||
    cleanDoctorName
      .replace(/^Dr\.\s*/i, '')
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() ||
    'DR'

  const handleFieldBlur = (field, rawValue) => {
    const err = validateSingleField(field, rawValue)
    setFieldErrors((prev) => {
      if (!err) {
        if (!prev[field]) return prev
        const next = { ...prev }
        delete next[field]
        return next
      }
      return { ...prev, [field]: err }
    })
  }

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const err = validateSingleField(field, value)
      if (!err) {
        const next = { ...prev }
        delete next[field]
        return next
      }
      return { ...prev, [field]: err }
    })
  }

  const validate = () => {
    const errors = {}

    const refErr = validateSingleField('patientRef', patientRef)
    if (refErr) errors.patientRef = refErr

    Object.keys(NUMERIC_RULES).forEach((field) => {
      const msg = validateSingleField(field, formData[field])
      if (msg) errors[field] = msg
    })

    Object.keys(BINARY_RULES).forEach((field) => {
      const msg = validateSingleField(field, formData[field])
      if (msg) errors[field] = msg
    })

    setFieldErrors(errors)

    const firstKey = Object.keys(errors)[0]
    if (firstKey && typeof document !== 'undefined') {
      const domId = FIELD_DOM_IDS[firstKey]
      const targetEl = domId ? document.getElementById(domId) : null
      if (targetEl && typeof targetEl.focus === 'function') {
        targetEl.focus()
      }
    }

    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault()
    if (submittingRef.current || loading) return

    setApiError(null)
    if (!validate()) return

    submittingRef.current = true
    setLoading(true)

    const payload = Object.fromEntries(
      Object.entries(formData).map(([key, value]) => [
        key,
        ['anaemia', 'diabetes', 'high_blood_pressure', 'sex', 'smoking'].includes(key)
          ? Number.parseInt(value, 10)
          : Number.parseFloat(value),
      ])
    )
    const trimmedRef = patientRef.trim()
    payload.patient_reference_id = trimmedRef
    payload.patient_reference = trimmedRef

    try {
      const accessToken = localStorage.getItem('cardiopredict_access_token')
      const requestHeaders = { 'Content-Type': 'application/json' }
      if (accessToken) {
        requestHeaders['Authorization'] = `Bearer ${accessToken}`
      }

      // Strictly invoke Logistic Regression production endpoints (never neural net)
      const endpointsToTry = getPredictionCandidateUrls('lr')
      let response = null
      let data = null
      let lastParsedError = null

      for (const endpoint of endpointsToTry) {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 15000)

        try {
          let res = await fetch(endpoint, {
            method: 'POST',
            headers: requestHeaders,
            body: JSON.stringify(payload),
            signal: controller.signal,
          })

          if (res.status === 401) {
            const refreshed = await refreshAccessToken()
            if (refreshed) {
              requestHeaders['Authorization'] = `Bearer ${refreshed}`
              res = await fetch(endpoint, {
                method: 'POST',
                headers: requestHeaders,
                body: JSON.stringify(payload),
                signal: controller.signal,
              })
            } else if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('cardiopredict:session-expired'))
            }
          }
          clearTimeout(timeoutId)

          const parsedBody = await safeParseResponse(res)

          if (res.ok && parsedBody) {
            response = res
            data = parsedBody
            break
          } else {
            lastParsedError = parseApiError(null, res, parsedBody)
            if (res.status === 400 || res.status === 422) {
              const serverFields = extractFieldErrors(parsedBody)
              if (Object.keys(serverFields).length > 0) {
                setFieldErrors((prev) => ({ ...prev, ...serverFields }))
              }
              break
            }
          }
        } catch (fetchErr) {
          clearTimeout(timeoutId)
          lastParsedError = parseApiError(fetchErr)
        }
      }

      if (!response || !response.ok || !data) {
        throw new Error(
          lastParsedError?.message ||
          'Could not connect to the FastAPI prediction server. Please verify the backend is active.'
        )
      }

      const displayTimestamp = new Date().toLocaleString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })

      let persisted = null
      let persistenceStatus = 'saved'
      let persistenceError = null
      const recordTargetId = initialDraft?.recordId || initialRecord?.id || null
      const recordTargetCode = initialDraft?.assessmentCode || initialRecord?.assessmentCode || null

      try {
        persisted = await persistPredictionAssessment({
          patientInputs: payload,
          predictionData: data,
          existingRecordId: recordTargetId,
        })
        invalidateSwrResource(getDoctorCacheScope(doctorUser))
      } catch (err) {
        persistenceStatus = 'failed'
        persistenceError =
          err?.message ||
          'Prediction computed, but saving the assessment to the clinical database failed.'
      }

      setApiError(null)

      if (onPredictionSuccess) {
        onPredictionSuccess({
          predictionResponse: data,
          patientInputs: payload,
          patientRef: trimmedRef,
          assessmentId: persisted?.assessmentId || recordTargetId,
          assessmentCode: persisted?.assessmentCode || recordTargetCode || null,
          predictionCode: persisted?.predictionCode || null,
          persistenceStatus,
          persistenceError,
          displayTimestamp,
          draft: {
            patientRef: trimmedRef,
            formData: { ...formData },
            recordId: persisted?.assessmentId || recordTargetId,
            assessmentCode: persisted?.assessmentCode || recordTargetCode,
          },
        })
      }
    } catch (error) {
      setApiError(error.message || 'Unable to complete clinical prediction request.')
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  const performReset = () => {
    setFormData({ ...BLANK_FORM_STATE })
    setPatientRef('')
    setFieldErrors({})
    setApiError(null)
    setResetConfirmOpen(false)
  }

  const hasEnteredData =
    Boolean(patientRef && patientRef.trim()) ||
    Object.values(formData).some((v) => v !== '' && v !== null && v !== undefined)

  const handleRequestReset = () => {
    if (loading) return
    if (hasEnteredData) {
      setResetConfirmOpen(true)
    } else {
      performReset()
    }
  }

  const completedBiomarkers = countValidatedBiomarkers(formData)
  const patientRefReady = Boolean(patientRef && patientRef.trim())
  const canSubmit = patientRefReady && completedBiomarkers === 11

  const demoCount =
    (patientRefReady ? 1 : 0) +
    (!validateSingleField('age', formData.age) ? 1 : 0) +
    (!validateSingleField('sex', formData.sex) ? 1 : 0)
  const historyCount = ['anaemia', 'diabetes', 'high_blood_pressure', 'smoking'].filter(
    (k) => !validateSingleField(k, formData[k])
  ).length
  const labCount = ['ejection_fraction', 'serum_creatinine', 'serum_sodium', 'platelets', 'creatinine_phosphokinase'].filter(
    (k) => !validateSingleField(k, formData[k])
  ).length

  const applySampleProfile = (profileKey) => {
    const sample = SAMPLE_PROFILES[profileKey]
    if (!sample) return
    setPatientRef(sample.patientRef)
    setFormData({ ...sample.formData })
    setFieldErrors({})
    setApiError(null)
  }

  return (
    <div className="np-page-shell">
      {!embedded && (
        <header className="np-top-header">
          <div className="np-header-left">
            <div className="np-header-titles">
              <h1 className="np-header-title">Patient Risk Assessment</h1>
              <p className="np-header-subtitle">Clinical Decision Support Workspace</p>
            </div>
          </div>
          <div className="np-header-right">
            <ThemeToggle />
            <button
              type="button"
              className="np-header-profile-pill"
              onClick={() => setShowPhotoModal(true)}
            >
              <span className="np-avatar-ring" style={{ width: '30px', height: '30px' }}>
                <DoctorAvatar
                  photoUrl={doctorUser?.profilePhotoUrl || doctorUser?.profile_photo_url}
                  initials={avatarInitials}
                  alt={cleanDoctorName}
                  email={doctorUser?.email}
                />
              </span>
              <span className="np-header-profile-text">
                <span className="np-header-profile-name">{cleanDoctorName}</span>
                <span className="np-header-profile-role">{cleanRole}</span>
              </span>
            </button>
            <SecondaryButton size="sm" onClick={onLogout}>
              Sign Out
            </SecondaryButton>
          </div>
        </header>
      )}

      <div className="patient-assessment-shell">
        {/* Clean Full-Width Assessment Header */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          className="assessment-intro-card"
        >
          <div className="assessment-intro-text">
            <StatusBadge tone="cyan" dot size="sm">
              Logistic Regression Clinical Pipeline &bull; 11 Variables
            </StatusBadge>
            <h2>Patient Risk Assessment</h2>
            <p>
              Enter patient identification, baseline demographics, documented medical history, and laboratory biomarkers across all 11 model inputs to generate an individual prediction estimate.
            </p>
          </div>

          <div className="assessment-intro-actions">
            <SecondaryButton
              size="sm"
              onClick={() => applySampleProfile('moderate')}
              disabled={loading}
              title="Populate with sample clinical case PT-2026-042"
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Fill Example Inputs</span>
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              onClick={() => applySampleProfile('low')}
              disabled={loading}
              title="Populate lower-risk clinical profile sample"
            >
              Low Risk Sample
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              onClick={() => applySampleProfile('high')}
              disabled={loading}
              title="Populate elevated-risk clinical profile sample"
            >
              High Risk Sample
            </SecondaryButton>
            <SecondaryButton size="sm" onClick={handleRequestReset} disabled={loading}>
              <RotateCcw size={14} aria-hidden="true" />
              <span>Clear Form</span>
            </SecondaryButton>
          </div>
        </motion.section>

        {/* Clinical Decision-Support & Limitations Notice */}
        <div className="np-form-safety-banner" role="note" aria-label="Clinical Decision-Support Scope and Safety Notice">
          <ShieldCheck size={18} strokeWidth={2} style={{ color: 'var(--accent-cyan)', flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <div>
            <strong>Clinical Decision-Support Disclosure: </strong>
            This assessment outputs a <strong>model-estimated probability</strong> from a frozen Logistic Regression model (decision boundary 0.50). It is <strong>not a medical diagnosis</strong>, is not a substitute for clinician judgment, and has <strong>not been externally validated</strong>. Educational prototype only; not for medical decisions.
          </div>
        </div>

        {/* API Error Alert */}
        {apiError && (
          <ErrorState
            title="Prediction Error"
            message={apiError}
            onRetry={handleSubmit}
            retryDisabled={loading || !canSubmit}
          />
        )}

        {/* Validation Summary Banner */}
        {Object.keys(fieldErrors).length > 0 && (
          <div className="alert-banner warning" role="alert">
            <AlertTriangle size={18} strokeWidth={2} style={{ color: 'var(--risk-moderate)', flexShrink: 0 }} aria-hidden="true" />
            <div className="alert-text">
              <strong>Validation Required: </strong>
              <span>Please review and complete the {Object.keys(fieldErrors).length} highlighted clinical field(s) before generating a prediction.</span>
            </div>
          </div>
        )}

        {/* Full-Width Clinical Form Card */}
        <section className="assessment-form-card" aria-label="Patient Clinical Parameters Form">
          <div className="card-header">
            <div className="card-header-title-row">
              <h3 className="card-title">Clinical &amp; Laboratory Input Form</h3>
              <span className="card-counter-tag np-tabular">
                {completedBiomarkers} / 11 Features Validated
              </span>
            </div>
            <p className="card-subtitle">
              Required tracking ID plus 11 baseline variables. Valid measurements outside suggested reference spans trigger informational indicators without blocking submission.
            </p>
          </div>

          <div className="card-body">
            <form onSubmit={handleSubmit} noValidate>
              {/* Group 1: Patient Demographics */}
              <div className="form-group-section">
                <div className="section-title-row">
                  <span className="section-num">1</span>
                  <div>
                    <h4 className="section-heading">Patient Demographics</h4>
                    <p className="section-desc">Non-identifying tracking identifier, chronological age, and recorded biological sex</p>
                  </div>
                  <span className={`np-section-progress-pill ${demoCount === 3 ? 'is-complete' : ''}`}>
                    {demoCount} / 3 Ready
                  </span>
                </div>

                <div className="assessment-grid-three">
                  <BiomarkerInput
                    id="param-patient-ref"
                    label="Patient Reference ID"
                    unit="Non-PII identifier"
                    tooltip="Non-identifying clinical tracking identifier stored with this assessment record (e.g. PT-2026-001)."
                    error={fieldErrors.patientRef}
                    errorId="ref-err"
                  >
                    <input
                      id="param-patient-ref"
                      type="text"
                      placeholder="e.g. PT-2026-001"
                      className={`form-input ${fieldErrors.patientRef ? 'has-error' : ''}`}
                      value={patientRef}
                      onChange={(e) => {
                        const val = e.target.value
                        setPatientRef(val)
                        if (fieldErrors.patientRef) {
                          handleFieldBlur('patientRef', val)
                        }
                      }}
                      onBlur={(e) => handleFieldBlur('patientRef', e.target.value)}
                      disabled={loading}
                      maxLength={40}
                      autoComplete="off"
                      aria-invalid={!!fieldErrors.patientRef}
                      aria-describedby={fieldErrors.patientRef ? 'ref-err' : undefined}
                    />
                  </BiomarkerInput>

                  <BiomarkerInput
                    id="param-age"
                    label="Age"
                    unit="years (1–120)"
                    tooltip="Chronological age at assessment. Dataset cohort range: 40–95 years (mean ~60.8)."
                    error={fieldErrors.age}
                    errorId="age-err"
                    referenceStatus={evaluateReferenceRange('age', formData.age)}
                  >
                    <input
                      id="param-age"
                      type="number"
                      inputMode="decimal"
                      min={1}
                      max={120}
                      step="any"
                      placeholder="e.g. 60"
                      className={`form-input ${fieldErrors.age ? 'has-error' : ''}`}
                      value={formData.age}
                      onChange={(e) => handleInputChange('age', e.target.value)}
                      onBlur={(e) => handleFieldBlur('age', e.target.value)}
                      disabled={loading}
                      aria-invalid={!!fieldErrors.age}
                      aria-describedby={fieldErrors.age ? 'age-err' : undefined}
                    />
                  </BiomarkerInput>

                  <BiomarkerInput
                    id="lbl-sex"
                    label="Biological Sex"
                    unit="Female (0) / Male (1)"
                    tooltip="Recorded biological sex indicator from dataset specification (0 = Female, 1 = Male)."
                    error={fieldErrors.sex}
                    errorId="sex-err"
                  >
                    <SegmentedClinicalToggle
                      labelId="lbl-sex"
                      errorId="sex-err"
                      value={formData.sex}
                      onChange={(val) => handleInputChange('sex', val)}
                      disabled={loading}
                      hasError={!!fieldErrors.sex}
                      zeroLabel="Female (0)"
                      oneLabel="Male (1)"
                      variant="demographic"
                    />
                  </BiomarkerInput>
                </div>
              </div>

              {/* Group 2: Medical History */}
              <div className="form-group-section">
                <div className="section-title-row">
                  <span className="section-num">2</span>
                  <div>
                    <h4 className="section-heading">Medical History</h4>
                    <p className="section-desc">Documented baseline conditions and active smoking status (0 = No, 1 = Yes)</p>
                  </div>
                  <span className={`np-section-progress-pill ${historyCount === 4 ? 'is-complete' : ''}`}>
                    {historyCount} / 4 Ready
                  </span>
                </div>

                <div className="assessment-grid-two">
                  {[
                    {
                      key: 'anaemia',
                      label: 'Anaemia',
                      unit: 'Hb < 12 g/dL',
                      id: 'lbl-anaemia',
                      errId: 'anaemia-err',
                      tip: 'Documented decrease in red blood cells or hemoglobin concentration (<12 g/dL).',
                    },
                    {
                      key: 'diabetes',
                      label: 'Diabetes',
                      unit: 'Confirmed diagnosis',
                      id: 'lbl-diabetes',
                      errId: 'diabetes-err',
                      tip: 'Documented baseline history of diabetes mellitus.',
                    },
                    {
                      key: 'high_blood_pressure',
                      label: 'High Blood Pressure',
                      unit: 'Hypertension history',
                      id: 'lbl-hbp',
                      errId: 'hbp-err',
                      tip: 'Documented arterial hypertension in the patient clinical record.',
                    },
                    {
                      key: 'smoking',
                      label: 'Smoking',
                      unit: 'Active tobacco habit',
                      id: 'lbl-smoking',
                      errId: 'smoking-err',
                      tip: 'Active combustible tobacco consumption at clinical assessment time.',
                    },
                  ].map((item) => (
                    <BiomarkerInput
                      key={item.key}
                      id={item.id}
                      label={item.label}
                      unit={item.unit}
                      tooltip={item.tip}
                      error={fieldErrors[item.key]}
                      errorId={item.errId}
                    >
                      <SegmentedClinicalToggle
                        labelId={item.id}
                        errorId={item.errId}
                        value={formData[item.key]}
                        onChange={(val) => handleInputChange(item.key, val)}
                        disabled={loading}
                        hasError={!!fieldErrors[item.key]}
                        zeroLabel="No (0)"
                        oneLabel="Yes (1)"
                        variant="clinical"
                      />
                    </BiomarkerInput>
                  ))}
                </div>
              </div>

              {/* Group 3: Laboratory & Cardiac Measurements */}
              <div className="form-group-section">
                <div className="section-title-row">
                  <span className="section-num">3</span>
                  <div>
                    <h4 className="section-heading">Laboratory &amp; Cardiac Measurements</h4>
                    <p className="section-desc">Quantitative cardiac function and serum chemistry readings with non-blocking reference anchors</p>
                  </div>
                  <span className={`np-section-progress-pill ${labCount === 5 ? 'is-complete' : ''}`}>
                    {labCount} / 5 Ready
                  </span>
                </div>

                <div className="assessment-grid-three">
                  <BiomarkerInput
                    id="param-ef"
                    label="Ejection Fraction"
                    unit="% (1–100; ref 50–70)"
                    tooltip="Percentage of blood pumped out of the left ventricle each beat. Cohort range: 14–80%. Color bar shows informational ref bounds only."
                    error={fieldErrors.ejection_fraction}
                    errorId="ef-err"
                    referenceStatus={evaluateReferenceRange('ejection_fraction', formData.ejection_fraction)}
                  >
                    <input
                      id="param-ef"
                      type="number"
                      inputMode="decimal"
                      min={1}
                      max={100}
                      step="any"
                      placeholder="e.g. 38"
                      className={`form-input ${fieldErrors.ejection_fraction ? 'has-error' : ''}`}
                      value={formData.ejection_fraction}
                      onChange={(e) => handleInputChange('ejection_fraction', e.target.value)}
                      onBlur={(e) => handleFieldBlur('ejection_fraction', e.target.value)}
                      disabled={loading}
                      aria-invalid={!!fieldErrors.ejection_fraction}
                      aria-describedby={fieldErrors.ejection_fraction ? 'ef-err' : undefined}
                    />
                  </BiomarkerInput>

                  <BiomarkerInput
                    id="param-creatinine"
                    label="Serum Creatinine"
                    unit="mg/dL (ref 0.7–1.3)"
                    tooltip="Renal filtration marker in blood serum. Valid input range: 0.1–25 mg/dL. Color bar shows informational ref bounds only."
                    error={fieldErrors.serum_creatinine}
                    errorId="creat-err"
                    referenceStatus={evaluateReferenceRange('serum_creatinine', formData.serum_creatinine)}
                  >
                    <input
                      id="param-creatinine"
                      type="number"
                      inputMode="decimal"
                      min={0.1}
                      max={25}
                      step="any"
                      placeholder="e.g. 1.1"
                      className={`form-input ${fieldErrors.serum_creatinine ? 'has-error' : ''}`}
                      value={formData.serum_creatinine}
                      onChange={(e) => handleInputChange('serum_creatinine', e.target.value)}
                      onBlur={(e) => handleFieldBlur('serum_creatinine', e.target.value)}
                      disabled={loading}
                      aria-invalid={!!fieldErrors.serum_creatinine}
                      aria-describedby={fieldErrors.serum_creatinine ? 'creat-err' : undefined}
                    />
                  </BiomarkerInput>

                  <BiomarkerInput
                    id="param-sodium"
                    label="Serum Sodium"
                    unit="mEq/L (ref 135–145)"
                    tooltip="Extracellular plasma sodium level. Valid input range: 50–200 mEq/L. Color bar shows informational ref bounds only."
                    error={fieldErrors.serum_sodium}
                    errorId="sod-err"
                    referenceStatus={evaluateReferenceRange('serum_sodium', formData.serum_sodium)}
                  >
                    <input
                      id="param-sodium"
                      type="number"
                      inputMode="decimal"
                      min={50}
                      max={200}
                      step="any"
                      placeholder="e.g. 137"
                      className={`form-input ${fieldErrors.serum_sodium ? 'has-error' : ''}`}
                      value={formData.serum_sodium}
                      onChange={(e) => handleInputChange('serum_sodium', e.target.value)}
                      onBlur={(e) => handleFieldBlur('serum_sodium', e.target.value)}
                      disabled={loading}
                      aria-invalid={!!fieldErrors.serum_sodium}
                      aria-describedby={fieldErrors.serum_sodium ? 'sod-err' : undefined}
                    />
                  </BiomarkerInput>

                  <BiomarkerInput
                    id="param-platelets"
                    label="Platelets"
                    unit="cells/µL (ref 150k–450k)"
                    tooltip="Peripheral thrombocyte count. Valid input range: 1–1,500,000 cells/µL. Color bar shows informational ref bounds only."
                    error={fieldErrors.platelets}
                    errorId="plat-err"
                    referenceStatus={evaluateReferenceRange('platelets', formData.platelets)}
                  >
                    <input
                      id="param-platelets"
                      type="number"
                      inputMode="decimal"
                      min={1}
                      max={1500000}
                      step="any"
                      placeholder="e.g. 260000"
                      className={`form-input ${fieldErrors.platelets ? 'has-error' : ''}`}
                      value={formData.platelets}
                      onChange={(e) => handleInputChange('platelets', e.target.value)}
                      onBlur={(e) => handleFieldBlur('platelets', e.target.value)}
                      disabled={loading}
                      aria-invalid={!!fieldErrors.platelets}
                      aria-describedby={fieldErrors.platelets ? 'plat-err' : undefined}
                    />
                  </BiomarkerInput>

                  <BiomarkerInput
                    id="param-cpk"
                    label="Creatinine Phosphokinase"
                    unit="mcg/L (ref 10–120)"
                    tooltip="Enzyme concentration reflecting muscle or myocardial cell turnover. Valid range: 1–10,000 mcg/L."
                    error={fieldErrors.creatinine_phosphokinase}
                    errorId="cpk-err"
                    referenceStatus={evaluateReferenceRange('creatinine_phosphokinase', formData.creatinine_phosphokinase)}
                  >
                    <input
                      id="param-cpk"
                      type="number"
                      inputMode="decimal"
                      min={1}
                      max={10000}
                      step="any"
                      placeholder="e.g. 250"
                      className={`form-input ${fieldErrors.creatinine_phosphokinase ? 'has-error' : ''}`}
                      value={formData.creatinine_phosphokinase}
                      onChange={(e) => handleInputChange('creatinine_phosphokinase', e.target.value)}
                      onBlur={(e) => handleFieldBlur('creatinine_phosphokinase', e.target.value)}
                      disabled={loading}
                      aria-invalid={!!fieldErrors.creatinine_phosphokinase}
                      aria-describedby={fieldErrors.creatinine_phosphokinase ? 'cpk-err' : undefined}
                    />
                  </BiomarkerInput>
                </div>
              </div>

              {/* Refined Prediction Processing State */}
              {loading && (
                <div className="np-loading-overlay-card">
                  <LoadingState
                    compact
                    title="Generating Clinical Risk Assessment"
                    description="Transmitting validated 11-biomarker vector to the Logistic Regression pipeline and computing standardized feature contributions..."
                  />
                </div>
              )}

              <div className="np-form-sticky-spacer" aria-hidden="true" />

              {/* Sticky Live Preview Footer Bar */}
              <AssessmentStickyFooter
                completedCount={completedBiomarkers}
                totalCount={11}
                patientRefReady={patientRefReady}
                canSubmit={canSubmit}
                loading={loading}
                onReset={handleRequestReset}
              />
            </form>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={performReset}
        title="Reset Clinical Assessment Form?"
        kicker="Confirm Reset"
        description="Clearing the form will erase the entered Patient Reference ID and all clinical biomarker values currently in this session."
        confirmLabel="Reset All Inputs"
        cancelLabel="Keep Entered Values"
        tone="danger"
      />

      {showPhotoModal && (
        <Suspense fallback={null}>
          <DoctorProfilePhotoModal
            isOpen={showPhotoModal}
            onClose={() => setShowPhotoModal(false)}
            doctorUser={doctorUser}
            currentPhotoUrl={doctorUser?.profilePhotoUrl || doctorUser?.profile_photo_url}
            onPhotoUpdated={(newPhotoUrl) => {
              if (onUpdateDoctorUser) {
                onUpdateDoctorUser({ profilePhotoUrl: newPhotoUrl, profile_photo_url: newPhotoUrl })
              }
            }}
          />
        </Suspense>
      )}
    </div>
  )
}
