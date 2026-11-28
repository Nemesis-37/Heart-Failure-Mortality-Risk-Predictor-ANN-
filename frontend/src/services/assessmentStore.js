/**
 * assessmentStore.js
 * Client-side API & doctor-scoped clinical record utilities for /api/assessments and /api/history.
 * Enforces strict per-doctor partition (fail closed when unauthenticated or on HTTP 401/403).
 */

import { authorizedFetch } from '../apiConfig.js'
import { parseApiError } from '../utils/clinicalRecords.js'

const LEGACY_ASSESSMENTS_KEY = 'hf_patient_assessments_v1'
const LEGACY_PREDICTIONS_KEY = 'hf_patient_predictions_v1'
const SCOPED_ASSESSMENTS_PREFIX = 'hf_patient_assessments_v2:'
const SCOPED_PREDICTIONS_PREFIX = 'hf_patient_predictions_v2:'

function purgeLegacyUnscopedKeys() {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.removeItem(LEGACY_ASSESSMENTS_KEY)
    localStorage.removeItem(LEGACY_PREDICTIONS_KEY)
  } catch {
    // Ignore storage access failure
  }
}

export function clearClinicalLocalCaches() {
  if (typeof localStorage === 'undefined') return
  try {
    purgeLegacyUnscopedKeys()
    localStorage.removeItem('cardiopredict_doctor_profile_photo')
    localStorage.removeItem('cardiopredict_doctor_profile_photo_base64')
    const toRemove = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (
        k &&
        (k.startsWith(SCOPED_ASSESSMENTS_PREFIX) ||
          k.startsWith(SCOPED_PREDICTIONS_PREFIX))
      ) {
        toRemove.push(k)
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k))
  } catch {
    // Ignore storage cleanup error
  }
}

export function resolveAuthenticatedDoctorScope(explicitScope = null) {
  if (explicitScope && String(explicitScope).trim() && String(explicitScope).trim().toLowerCase() !== 'anon') {
    return String(explicitScope).trim().toLowerCase()
  }
  if (typeof localStorage === 'undefined') return null
  try {
    const token = localStorage.getItem('cardiopredict_access_token')
    if (!token) return null
    const rawDoc = localStorage.getItem('cardiopredict_current_doctor')
    if (rawDoc) {
      const parsed = JSON.parse(rawDoc)
      const id = parsed?.doctorId || parsed?.doctor_id || parsed?.email
      if (id) return String(id).trim().toLowerCase()
    }
  } catch {
    // Fail closed if profile unreadable
  }
  return null
}

export function mapBackendAssessment(d) {
  return {
    id: d.id || d.assessment_id,
    assessmentCode: d.assessment_code || (d.id ? `ASM-${String(d.id).slice(0, 8).toUpperCase()}` : '—'),
    patientReferenceId: d.patient_reference_id ?? d.patient_reference ?? null,
    doctorId: d.doctor_id || null,
    doctorName: null, // Not provided by AssessmentOut; never fabricate
    age: d.age,
    anaemia: d.anaemia,
    creatinine_phosphokinase: d.creatinine_phosphokinase,
    diabetes: d.diabetes,
    ejection_fraction: d.ejection_fraction,
    high_blood_pressure: d.high_blood_pressure,
    platelets: d.platelets,
    serum_creatinine: d.serum_creatinine,
    serum_sodium: d.serum_sodium,
    sex: d.sex,
    smoking: d.smoking,
    model: d.selected_model || null,
    predictedClass: d.predicted_class ?? null,
    predictedLabel:
      d.predicted_class === 1
        ? 'Death event predicted'
        : d.predicted_class === 0
          ? 'No death event predicted'
          : null,
    predictedProbability: d.predicted_probability ?? null,
    createdAt: d.created_at || null,
    updatedAt: d.updated_at || null,
    recordSource: 'api',
  }
}

export function mapBackendPrediction(p) {
  return {
    id: p.id,
    predictionCode: p.prediction_code || (p.id ? `PRD-${String(p.id).slice(0, 8).toUpperCase()}` : '—'),
    assessmentId: p.assessment_id || null,
    assessmentCode: p.assessment_code || null,
    patientReferenceId: p.patient_reference_id ?? null,
    modelName: p.model_name || null,
    predictedClass: p.predicted_class ?? null,
    predictedLabel:
      p.predicted_class === 1
        ? 'Death event predicted'
        : p.predicted_class === 0
          ? 'No death event predicted'
          : 'Classification unavailable',
    predictedProbability: p.predicted_probability ?? null,
    classificationThreshold: p.classification_threshold ?? 0.5,
    modelVersion: p.model_version || null,
    createdAt: p.created_at || null,
    recordSource: 'api',
  }
}

export const getAssessments = (doctorScope = null) => {
  purgeLegacyUnscopedKeys()
  const scope = resolveAuthenticatedDoctorScope(doctorScope)
  if (!scope || typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(`${SCOPED_ASSESSMENTS_PREFIX}${scope}`)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.map((item) => ({ ...item, recordSource: item.recordSource || 'cached_fallback' }))
      : []
  } catch {
    return []
  }
}

export const getAssessmentById = (id, doctorScope = null) => {
  const records = getAssessments(doctorScope)
  return records.find((r) => r.id === id || r.assessmentCode === id) || null
}

export const saveAssessment = (assessment, doctorScope = null) => {
  purgeLegacyUnscopedKeys()
  const scope = resolveAuthenticatedDoctorScope(doctorScope || assessment?.doctorId)
  const records = scope ? getAssessments(scope) : []
  const now = new Date().toISOString()
  const displayTime = new Date().toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const existingIndex = records.findIndex(
    (r) => r.id === assessment.id || (assessment.id && r.assessmentCode === assessment.id)
  )

  if (existingIndex >= 0) {
    const existing = records[existingIndex]
    const paramsChanged = [
      'age',
      'anaemia',
      'creatinine_phosphokinase',
      'diabetes',
      'ejection_fraction',
      'high_blood_pressure',
      'platelets',
      'serum_creatinine',
      'serum_sodium',
      'sex',
      'smoking',
    ].some((k) => String(existing[k]) !== String(assessment[k]))

    const updatedRecord = {
      ...existing,
      ...assessment,
      version: (existing.version || 1) + 1,
      updatedAt: now,
      displayUpdatedAt: displayTime,
      isPredictionStale: paramsChanged ? true : existing.isPredictionStale,
      recordSource: 'local_cache',
    }

    records[existingIndex] = updatedRecord
    if (scope && typeof localStorage !== 'undefined') {
      localStorage.setItem(`${SCOPED_ASSESSMENTS_PREFIX}${scope}`, JSON.stringify(records))
    }
    return updatedRecord
  }

  const count = records.length + 1
  const code = `ASM-2026-${String(count).padStart(4, '0')}`
  const newRecord = {
    id: assessment.id || `asm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    assessmentCode: code,
    patientReferenceId: assessment.patientReferenceId?.trim() || null,
    doctorId: assessment.doctorId || scope || null,
    doctorName: assessment.doctorName || null,
    age: Number(assessment.age) || 60,
    anaemia: Number(assessment.anaemia) || 0,
    creatinine_phosphokinase: Number(assessment.creatinine_phosphokinase) || 250,
    diabetes: Number(assessment.diabetes) || 0,
    ejection_fraction: Number(assessment.ejection_fraction) || 38,
    high_blood_pressure: Number(assessment.high_blood_pressure) || 0,
    platelets: Number(assessment.platelets) || 260000,
    serum_creatinine: Number(assessment.serum_creatinine) || 1.1,
    serum_sodium: Number(assessment.serum_sodium) || 137,
    sex: assessment.sex !== undefined && assessment.sex !== null ? Number(assessment.sex) : 1,
    smoking: Number(assessment.smoking) || 0,
    model: assessment.model || null,
    predictedClass: assessment.predictedClass ?? null,
    predictedLabel: assessment.predictedLabel || null,
    predictedProbability: assessment.predictedProbability ?? null,
    predictionTimestamp: assessment.predictionTimestamp || null,
    isPredictionStale: false,
    version: 1,
    createdAt: now,
    displayCreatedAt: displayTime,
    updatedAt: now,
    recordSource: 'local_cache',
  }

  records.unshift(newRecord)
  if (scope && typeof localStorage !== 'undefined') {
    localStorage.setItem(`${SCOPED_ASSESSMENTS_PREFIX}${scope}`, JSON.stringify(records))
  }
  return newRecord
}

export const deleteAssessment = (id, doctorScope = null) => {
  const scope = resolveAuthenticatedDoctorScope(doctorScope)
  if (!scope || typeof localStorage === 'undefined') return []
  const records = getAssessments(scope)
  const filtered = records.filter((r) => r.id !== id && r.assessmentCode !== id)
  localStorage.setItem(`${SCOPED_ASSESSMENTS_PREFIX}${scope}`, JSON.stringify(filtered))
  return filtered
}

export const getPredictions = (doctorScope = null) => {
  purgeLegacyUnscopedKeys()
  const scope = resolveAuthenticatedDoctorScope(doctorScope)
  if (!scope || typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(`${SCOPED_PREDICTIONS_PREFIX}${scope}`)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.map((item) => ({ ...item, recordSource: item.recordSource || 'cached_fallback' }))
      : []
  } catch {
    return []
  }
}

export const getPredictionById = (id, doctorScope = null) => {
  const list = getPredictions(doctorScope)
  return list.find((p) => p.id === id || p.predictionCode === id) || null
}

export const savePrediction = (prediction, doctorScope = null) => {
  purgeLegacyUnscopedKeys()
  const scope = resolveAuthenticatedDoctorScope(doctorScope)
  const list = scope ? getPredictions(scope) : []
  const now = new Date().toISOString()
  const displayTime = new Date().toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })

  const count = list.length + 1
  const code = `PRD-2026-${String(count).padStart(4, '0')}`

  const newPrediction = {
    id: prediction.id || `prd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    predictionCode: code,
    assessmentId: prediction.assessmentId || null,
    assessmentCode: prediction.assessmentCode || 'ASM-RECORD',
    patientReferenceId: prediction.patientReferenceId?.trim() || null,
    modelName: prediction.modelName || 'Logistic Regression',
    predictedClass:
      prediction.predictedClass !== undefined && prediction.predictedClass !== null
        ? Number(prediction.predictedClass)
        : 0,
    predictedLabel:
      prediction.predictedLabel ||
      (Number(prediction.predictedClass) === 1 ? 'Death event predicted' : 'No death event predicted'),
    predictedProbability:
      prediction.predictedProbability !== undefined && prediction.predictedProbability !== null
        ? Number(prediction.predictedProbability)
        : 0,
    classificationThreshold: Number(prediction.classificationThreshold) || 0.5,
    modelVersion: prediction.modelVersion || 'v1.0.0',
    inputs: prediction.inputs || {},
    createdAt: now,
    displayCreatedAt: displayTime,
    recordSource: 'local_cache',
  }

  list.unshift(newPrediction)
  if (scope && typeof localStorage !== 'undefined') {
    localStorage.setItem(`${SCOPED_PREDICTIONS_PREFIX}${scope}`, JSON.stringify(list))
  }
  return newPrediction
}

export const deletePrediction = (id, doctorScope = null) => {
  const scope = resolveAuthenticatedDoctorScope(doctorScope)
  if (!scope || typeof localStorage === 'undefined') return []
  const list = getPredictions(scope)
  const filtered = list.filter((p) => p.id !== id && p.predictionCode !== id)
  localStorage.setItem(`${SCOPED_PREDICTIONS_PREFIX}${scope}`, JSON.stringify(filtered))
  return filtered
}

// ── Live Backend Persistence for Risk Assessment Submissions (HIGH-02) ─────

export async function persistPredictionAssessment({
  patientInputs,
  predictionData,
  existingRecordId = null,
}) {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('cardiopredict_access_token') : null
  if (!token) {
    throw new Error('Authentication required to save assessment records to the clinical database.')
  }

  const baseFeatures = {
    patient_reference_id: patientInputs.patient_reference_id,
    age: Number(patientInputs.age),
    anaemia: Number(patientInputs.anaemia),
    creatinine_phosphokinase: Number(patientInputs.creatinine_phosphokinase),
    diabetes: Number(patientInputs.diabetes),
    ejection_fraction: Number(patientInputs.ejection_fraction),
    high_blood_pressure: Number(patientInputs.high_blood_pressure),
    platelets: Number(patientInputs.platelets),
    serum_creatinine: Number(patientInputs.serum_creatinine),
    serum_sodium: Number(patientInputs.serum_sodium),
    sex: Number(patientInputs.sex),
    smoking: Number(patientInputs.smoking),
  }

  const predMeta = {
    model_name: predictionData.model || 'Logistic Regression',
    predicted_class: Number(predictionData.predicted_class),
    predicted_probability: Number(predictionData.predicted_probability),
    classification_threshold: Number(predictionData.threshold ?? 0.5),
    model_version: 'v1.0.0',
  }

  // Case A: Evaluating an existing persisted assessment -> PUT inputs + POST immutable prediction snapshot
  if (existingRecordId && !String(existingRecordId).startsWith('asm_')) {
    const putRes = await authorizedFetch(`/api/assessments/${encodeURIComponent(existingRecordId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(baseFeatures),
    })

    if (putRes.ok) {
      const updatedAsm = mapBackendAssessment(await putRes.json())
      const predRes = await authorizedFetch(
        `/api/assessments/${encodeURIComponent(existingRecordId)}/predictions`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(predMeta),
        }
      )

      if (!predRes.ok) {
        let predErr
        try {
          predErr = await predRes.json()
        } catch {
          predErr = null
        }
        throw new Error(parseApiError(predRes.status, predErr, 'Failed to archive prediction record.'))
      }

      const savedPred = await predRes.json()
      return {
        assessmentId: updatedAsm.id,
        assessmentCode: updatedAsm.assessmentCode,
        predictionCode: savedPred.prediction_code || savedPred.id,
        createdAt: savedPred.created_at || updatedAsm.updatedAt,
        recordSource: 'api',
      }
    }

    if (putRes.status !== 404) {
      let errBody
      try {
        errBody = await putRes.json()
      } catch {
        errBody = null
      }
      throw new Error(parseApiError(putRes.status, errBody, 'Failed to update existing assessment.'))
    }
  }

  // Case B: New assessment -> single atomic POST /api/assessments creates Assessment + Prediction
  const postRes = await authorizedFetch('/api/assessments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...baseFeatures,
      selected_model: predMeta.model_name,
      predicted_class: predMeta.predicted_class,
      predicted_probability: predMeta.predicted_probability,
      classification_threshold: predMeta.classification_threshold,
      model_version: predMeta.model_version,
    }),
  })

  if (!postRes.ok) {
    let errBody
    try {
      errBody = await postRes.json()
    } catch {
      errBody = null
    }
    throw new Error(parseApiError(postRes.status, errBody, 'Failed to persist assessment to database.'))
  }

  const created = mapBackendAssessment(await postRes.json())

  // Best-effort lookup of server-generated PRD-* code without re-running inference
  let predictionCode = null
  try {
    const histRes = await authorizedFetch('/api/history')
    if (histRes.ok) {
      const histList = await histRes.json()
      if (Array.isArray(histList)) {
        const match = histList.find((item) => String(item.assessment_id) === String(created.id))
        if (match?.prediction_code) {
          predictionCode = match.prediction_code
        }
      }
    }
  } catch {
    // Non-fatal: assessment is already persisted
  }

  return {
    assessmentId: created.id,
    assessmentCode: created.assessmentCode,
    predictionCode,
    createdAt: created.createdAt,
    recordSource: 'api',
  }
}

// ── Structured Stage 8 Backend API Queries (Fail Closed on 401/403) ──────────

export async function queryBackendAssessments({
  page = 1,
  limit = 10,
  search = '',
  includeSummary = false,
  doctorScope = null,
  signal,
} = {}) {
  purgeLegacyUnscopedKeys()
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('cardiopredict_access_token') : null
  const scope = resolveAuthenticatedDoctorScope(doctorScope)

  if (!token || !scope) {
    return {
      ok: false,
      aborted: false,
      source: 'auth_error',
      records: [],
      hasMore: false,
      totalCount: null,
      httpStatus: 401,
      errorMessage: 'Physician authentication required to view patient assessments.',
    }
  }

  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))
  if (search && search.trim()) {
    params.set('patient_reference', search.trim())
  }

  try {
    const requests = [authorizedFetch(`/api/assessments?${params.toString()}`, { signal })]
    if (includeSummary && !search?.trim()) {
      requests.push(authorizedFetch('/api/dashboard/summary', { signal }).catch(() => null))
    }

    const [res, summaryRes] = await Promise.all(requests)
    if (!res.ok) {
      let detailPayload = null
      try {
        detailPayload = await res.json()
      } catch {
        detailPayload = null
      }
      const errMsg = parseApiError(res.status, detailPayload, 'Unable to load assessments from server.')
      // CRITICAL (CRIT-01): Never return cached records on 401/403 authorization failures
      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          aborted: false,
          source: 'auth_error',
          records: [],
          hasMore: false,
          totalCount: null,
          httpStatus: res.status,
          errorMessage: errMsg,
        }
      }

      const scopedFallback = getAssessments(scope)
      return {
        ok: false,
        aborted: false,
        source: scopedFallback.length > 0 ? 'cached_fallback' : 'error',
        records: scopedFallback,
        hasMore: false,
        totalCount: null,
        httpStatus: res.status,
        errorMessage: errMsg,
      }
    }

    const data = await res.json()
    const mapped = Array.isArray(data) ? data.map(mapBackendAssessment) : []

    let totalCount = null
    if (summaryRes && summaryRes.ok) {
      try {
        const sData = await summaryRes.json()
        if (typeof sData?.total_assessments === 'number') {
          totalCount = sData.total_assessments
        }
      } catch {
        totalCount = null
      }
    }

    return {
      ok: true,
      aborted: false,
      source: 'api',
      records: mapped,
      hasMore: mapped.length >= limit,
      totalCount,
      httpStatus: res.status,
      errorMessage: null,
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      return {
        ok: false,
        aborted: true,
        source: 'aborted',
        records: [],
        hasMore: false,
        totalCount: null,
        httpStatus: null,
        errorMessage: null,
      }
    }
    const scopedFallback = getAssessments(scope)
    return {
      ok: false,
      aborted: false,
      source: scopedFallback.length > 0 ? 'cached_fallback' : 'error',
      records: scopedFallback,
      hasMore: false,
      totalCount: null,
      httpStatus: 0,
      errorMessage: 'Network error contacting assessments service. Live database connection unavailable.',
    }
  }
}

export async function fetchBackendAssessmentById(assessmentId, { signal } = {}) {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('cardiopredict_access_token') : null
  if (!token || !assessmentId) {
    return { ok: false, aborted: false, record: null, httpStatus: 401, errorMessage: 'Authentication required.' }
  }

  try {
    const res = await authorizedFetch(`/api/assessments/${encodeURIComponent(assessmentId)}`, { signal })
    if (!res.ok) {
      let payload = null
      try {
        payload = await res.json()
      } catch {
        payload = null
      }
      return {
        ok: false,
        aborted: false,
        record: null,
        httpStatus: res.status,
        errorMessage: parseApiError(res.status, payload, 'Unable to load assessment record details.'),
      }
    }
    const raw = await res.json()
    return { ok: true, aborted: false, record: mapBackendAssessment(raw), httpStatus: res.status, errorMessage: null }
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, aborted: true, record: null, httpStatus: null, errorMessage: null }
    }
    return { ok: false, aborted: false, record: null, httpStatus: 0, errorMessage: 'Network error loading record.' }
  }
}

export async function mutateBackendAssessment(method, assessmentId, payload) {
  const url = method === 'POST' ? '/api/assessments' : `/api/assessments/${encodeURIComponent(assessmentId)}`
  const res = await authorizedFetch(url, {
    method,
    headers: method === 'DELETE' ? {} : { 'Content-Type': 'application/json' },
    ...(method === 'DELETE' ? {} : { body: JSON.stringify(payload) }),
  })
  let data
  try {
    data = await res.json()
  } catch {
    data = null
  }
  if (!res.ok) {
    throw new Error(parseApiError(res.status, data, 'Failed to update assessment record.'))
  }
  return method === 'DELETE' ? data : mapBackendAssessment(data)
}

export async function queryBackendHistory({ doctorScope = null, signal } = {}) {
  purgeLegacyUnscopedKeys()
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('cardiopredict_access_token') : null
  const scope = resolveAuthenticatedDoctorScope(doctorScope)

  if (!token || !scope) {
    return {
      ok: false,
      aborted: false,
      source: 'auth_error',
      records: [],
      httpStatus: 401,
      errorMessage: 'Physician authentication required to inspect prediction history.',
    }
  }

  try {
    const res = await authorizedFetch('/api/history', { signal })
    if (!res.ok) {
      let detailPayload = null
      try {
        detailPayload = await res.json()
      } catch {
        detailPayload = null
      }
      const errMsg = parseApiError(res.status, detailPayload, 'Unable to retrieve prediction history.')
      // CRITICAL (CRIT-01): Never reveal cached records on 401/403
      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          aborted: false,
          source: 'auth_error',
          records: [],
          httpStatus: res.status,
          errorMessage: errMsg,
        }
      }

      const scopedFallback = getPredictions(scope)
      return {
        ok: false,
        aborted: false,
        source: scopedFallback.length > 0 ? 'cached_fallback' : 'error',
        records: scopedFallback,
        httpStatus: res.status,
        errorMessage: errMsg,
      }
    }

    const data = await res.json()
    const mapped = Array.isArray(data) ? data.map(mapBackendPrediction) : []

    return {
      ok: true,
      aborted: false,
      source: 'api',
      records: mapped,
      httpStatus: res.status,
      errorMessage: null,
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, aborted: true, source: 'aborted', records: [], httpStatus: null, errorMessage: null }
    }
    const scopedFallback = getPredictions(scope)
    return {
      ok: false,
      aborted: false,
      source: scopedFallback.length > 0 ? 'cached_fallback' : 'error',
      records: scopedFallback,
      httpStatus: 0,
      errorMessage: 'Network error retrieving prediction history. Live database unavailable.',
    }
  }
}

// ── Scoped compatibility helpers ────────────────────────────────────────────

export const fetchBackendAssessments = async (doctorScope = null) => {
  const result = await queryBackendAssessments({ page: 1, limit: 20, doctorScope })
  return result.ok ? result.records : []
}

export const fetchBackendPredictions = async (doctorScope = null) => {
  const result = await queryBackendHistory({ doctorScope })
  return result.ok ? result.records : []
}
