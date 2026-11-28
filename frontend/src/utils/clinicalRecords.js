/**
 * clinicalRecords.js
 * Shared pure utilities for Patient Assessments and Prediction History workspaces.
 */

export function parseApiError(status, detailPayload, fallbackMessage = 'Request failed.') {
  if (status === 401) {
    return 'Session expired or unauthorized (HTTP 401). Please sign in again to access live records.'
  }
  if (status === 403) {
    return 'Access forbidden (HTTP 403). Your current role or account cannot perform this action.'
  }
  if (status === 404) {
    return 'Record not found or restricted to another clinician (HTTP 404).'
  }
  if (status === 422) {
    if (Array.isArray(detailPayload?.detail) && detailPayload.detail.length > 0) {
      const first = detailPayload.detail[0]
      return `Validation error (HTTP 422): ${first?.msg || 'Please verify submitted values.'}`
    }
    return typeof detailPayload?.detail === 'string'
      ? `Validation error (HTTP 422): ${detailPayload.detail}`
      : 'Validation error (HTTP 422): Please check input format.'
  }
  if (status >= 500) {
    return `Server error (HTTP ${status}). The clinical backend could not complete this request.`
  }
  if (typeof detailPayload?.detail === 'string' && detailPayload.detail.trim()) {
    return detailPayload.detail
  }
  return fallbackMessage
}

export function formatClinicalTimestamp(isoString, displayFallback = null) {
  if (displayFallback) return displayFallback
  if (!isoString) return '—'
  const dt = new Date(isoString)
  if (Number.isNaN(dt.getTime())) return String(isoString)
  return dt.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatClinicalDateShort(isoString, displayFallback = null) {
  if (isoString) {
    const dt = new Date(isoString)
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    }
  }
  return displayFallback || '—'
}

export function matchesDateWindow(isoString, rangeKey, customDate = '') {
  if (!rangeKey || rangeKey === 'ALL') return true
  if (!isoString) return false
  const dt = new Date(isoString)
  if (Number.isNaN(dt.getTime())) return false

  if (rangeKey === 'CUSTOM') {
    if (!customDate) return true
    return dt.toISOString().slice(0, 10) === customDate
  }

  const now = new Date()
  if (rangeKey === 'TODAY') {
    return (
      dt.getFullYear() === now.getFullYear() &&
      dt.getMonth() === now.getMonth() &&
      dt.getDate() === now.getDate()
    )
  }

  const days = rangeKey === '7D' ? 7 : rangeKey === '30D' ? 30 : rangeKey === '90D' ? 90 : 0
  if (days <= 0) return true
  const cutoff = now.getTime() - days * 24 * 60 * 60 * 1000
  return dt.getTime() >= cutoff
}

export function resolveRecordProbabilityBand(probability) {
  if (probability === null || probability === undefined || Number.isNaN(Number(probability))) {
    return null
  }
  const pct = Number(probability) * 100
  if (pct >= 50) return 'HIGH_BAND'
  if (pct >= 35) return 'MODERATE_BAND'
  return 'LOW_BAND'
}
