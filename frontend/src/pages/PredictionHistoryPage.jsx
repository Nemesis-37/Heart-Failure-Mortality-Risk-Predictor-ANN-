import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  ClipboardList,
  Database,
  Eye,
  Info,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { deletePrediction, queryBackendHistory } from '../services/assessmentStore.js'
import PatientSupportCard from '../components/PatientSupportCard.jsx'
import {
  formatClinicalTimestamp,
  matchesDateWindow,
  resolveRecordProbabilityBand,
} from '../utils/clinicalRecords.js'
import {
  buildSwrKey,
  getDoctorCacheScope,
  invalidateSwrResource,
  readSwrCache,
  writeSwrCache,
} from '../utils/swrCache.js'
import {
  DangerButton,
  DataTableShell,
  DataTableToolbar,
  EmptyState,
  ErrorState,
  GlassCard,
  ModalCloseButton,
  ModalDialog,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SkeletonBlock,
  StatusBadge,
} from '../components/ui/index.js'

const PAGE_SIZE = 10

export default function PredictionHistoryPage({
  doctorUser,
  onNavigate,
  onSelectAssessment,
  initialSearch = '',
}) {
  const scope = getDoctorCacheScope(doctorUser)
  const cacheKey = buildSwrKey(scope, 'prediction_history_v2')
  const cached = useMemo(() => readSwrCache(cacheKey), [cacheKey])

  const [predictions, setPredictions] = useState(() => cached.data?.records || [])
  const [dataSource, setDataSource] = useState(() =>
    cached.hit ? cached.data?.source || 'api' : 'loading'
  )
  const [loading, setLoading] = useState(!cached.hit)
  const [refreshing, setRefreshing] = useState(false)
  const [apiError, setApiError] = useState('')

  const [searchTerm, setSearchTerm] = useState(initialSearch || '')
  const [modelFilter, setModelFilter] = useState('ALL')
  const [classFilter, setClassFilter] = useState('ALL')
  const [dateFilter, setDateFilter] = useState('ALL')
  const [sortOrder, setSortOrder] = useState('NEWEST')
  const [currentPage, setCurrentPage] = useState(1)

  const [selectedPrediction, setSelectedPrediction] = useState(null)
  const [predictionToDelete, setPredictionToDelete] = useState(null)
  const [showInputParams, setShowInputParams] = useState(false)

  const requestSeqRef = useRef(0)
  const abortRef = useRef(null)
  const activeScopeRef = useRef(scope)

  useEffect(() => {
    activeScopeRef.current = scope
  }, [scope])

  const loadPredictions = useCallback(
    async ({ isManualRefresh = false } = {}) => {
      if (abortRef.current) abortRef.current.abort()
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      abortRef.current = controller
      const seq = ++requestSeqRef.current
      const reqScope = scope

      if (isManualRefresh) setRefreshing(true)
      else setLoading((prev) => prev || predictions.length === 0)
      setApiError('')

      const res = await queryBackendHistory({
        doctorScope: reqScope,
        signal: controller?.signal,
      })
      if (res.aborted || seq !== requestSeqRef.current || activeScopeRef.current !== reqScope) return

      if (res.ok) {
        setPredictions(res.records)
        setDataSource('api')
        writeSwrCache(cacheKey, { records: res.records, source: 'api' })
      } else {
        setApiError(res.errorMessage || 'Unable to load historical prediction runs.')
        const authDenied =
          res.source === 'auth_error' || res.httpStatus === 401 || res.httpStatus === 403
        if (!authDenied && res.records.length > 0 && res.source === 'cached_fallback') {
          setPredictions(res.records)
          setDataSource('cached_fallback')
        } else {
          setPredictions([])
          setDataSource('error')
        }
      }

      setLoading(false)
      setRefreshing(false)
    },
    [cacheKey, predictions.length, scope]
  )

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (active) void loadPredictions()
    })
    return () => {
      active = false
      if (abortRef.current) abortRef.current.abort()
    }
  }, [loadPredictions])

  const distinctModels = useMemo(() => {
    return Array.from(new Set(predictions.map((p) => p.modelName).filter(Boolean)))
  }, [predictions])

  const hasMultipleModels = distinctModels.length > 1

  const filteredPredictions = useMemo(() => {
    const q = searchTerm.toLowerCase().trim()
    return predictions
      .filter((p) => {
        const matchesSearch =
          !q ||
          (p.predictionCode && p.predictionCode.toLowerCase().includes(q)) ||
          (p.assessmentCode && p.assessmentCode.toLowerCase().includes(q)) ||
          (p.patientReferenceId && p.patientReferenceId.toLowerCase().includes(q))

        const matchesModel =
          !hasMultipleModels || modelFilter === 'ALL' || p.modelName === modelFilter

        const band = resolveRecordProbabilityBand(p.predictedProbability)
        const matchesClass =
          classFilter === 'ALL' ||
          (classFilter === 'POSITIVE' && p.predictedClass === 1) ||
          (classFilter === 'NEGATIVE' && p.predictedClass === 0) ||
          band === classFilter

        const matchesDate = matchesDateWindow(p.createdAt, dateFilter)

        return matchesSearch && matchesModel && matchesClass && matchesDate
      })
      .sort((a, b) => {
        if (sortOrder === 'OLDEST') {
          return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
        }
        if (sortOrder === 'PROB_DESC') {
          return Number(b.predictedProbability ?? -1) - Number(a.predictedProbability ?? -1)
        }
        if (sortOrder === 'PROB_ASC') {
          return Number(a.predictedProbability ?? 999) - Number(b.predictedProbability ?? 999)
        }
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      })
  }, [predictions, searchTerm, hasMultipleModels, modelFilter, classFilter, dateFilter, sortOrder])

  const totalPages = Math.max(1, Math.ceil(filteredPredictions.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedPredictions = filteredPredictions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  )

  const handleOpenDetails = (pred) => {
    setSelectedPrediction(pred)
    setShowInputParams(false)
  }

  const handleConfirmDeleteLocal = () => {
    if (!predictionToDelete) return
    deletePrediction(predictionToDelete.id, scope)
    invalidateSwrResource(scope)
    if (selectedPrediction?.id === predictionToDelete.id) {
      setSelectedPrediction(null)
    }
    setPredictions((prev) => prev.filter((item) => item.id !== predictionToDelete.id))
    setPredictionToDelete(null)
  }

  const resetFilters = () => {
    setSearchTerm('')
    setModelFilter('ALL')
    setClassFilter('ALL')
    setDateFilter('ALL')
    setSortOrder('NEWEST')
    setCurrentPage(1)
  }

  const activeFilterChips = []
  if (searchTerm.trim()) activeFilterChips.push(`Search: "${searchTerm.trim()}"`)
  if (classFilter !== 'ALL') activeFilterChips.push(`Category: ${classFilter}`)
  if (dateFilter !== 'ALL') activeFilterChips.push(`Date: ${dateFilter}`)
  if (hasMultipleModels && modelFilter !== 'ALL') activeFilterChips.push(`Model: ${modelFilter}`)

  return (
    <div className="np-page-shell">
      <PageHeader
        badge={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Database size={12} aria-hidden="true" />
            <span>
              {dataSource === 'cached_fallback'
                ? 'Cached Offline Fallback (Not Confirmed Live)'
                : 'Historical Prediction Log'}
            </span>
          </span>
        }
        badgeTone={dataSource === 'cached_fallback' ? 'moderate' : 'cyan'}
        badgeDot
        title="Prediction History"
        description="Inspect archived model outputs, thresholds, and assessment references without recalculating or modifying historical runs."
        meta={
          <div className="np-toolbar-meta-row np-tabular">
            {!loading && dataSource !== 'error' && (
              <StatusBadge tone="neutral" size="sm">
                Total Archived Runs: {predictions.length}
              </StatusBadge>
            )}
            <StatusBadge tone="neutral" size="sm">
              Model: {distinctModels.length === 1 ? distinctModels[0] : 'Logistic Regression'}
            </StatusBadge>
          </div>
        }
        actions={
          <div className="np-btn-group-inline">
            <SecondaryButton size="sm" onClick={() => onNavigate('assessments')}>
              <ClipboardList size={15} aria-hidden="true" />
              <span>Patient Assessments</span>
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              onClick={() => void loadPredictions({ isManualRefresh: true })}
              disabled={refreshing || loading}
              aria-label="Refresh prediction history"
            >
              <RefreshCw size={15} className={refreshing ? 'np-btn-spinner' : ''} aria-hidden="true" />
              <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
            </SecondaryButton>
            <PrimaryButton onClick={() => onNavigate('prediction')}>
              <Activity size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>New Assessment</span>
            </PrimaryButton>
          </div>
        }
      />

      {dataSource === 'cached_fallback' && (
        <div className="np-records-banner is-cached" role="status">
          <AlertTriangle size={16} style={{ color: 'var(--risk-moderate)', flexShrink: 0 }} aria-hidden="true" />
          <div>
            <strong>Showing Cached Local Fallback Entries:</strong> Live `/api/history` records could not be verified{apiError ? ` (${apiError})` : ''}. Entries shown from browser cache may be stale.
          </div>
        </div>
      )}

      {apiError && dataSource !== 'cached_fallback' && (
        <ErrorState
          title="Unable to Load Prediction History"
          message={apiError}
          onRetry={() => void loadPredictions({ isManualRefresh: true })}
        />
      )}

      <div className="np-history-notice-box" role="note">
        <Info size={16} style={{ color: 'var(--accent-cyan)', flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
        <span>
          <strong>Historical Record Notice:</strong> Rows below preserve stored point-in-time model outputs (`model_name`, probability, `0.50` threshold, timestamp) rather than the patient&rsquo;s current clinical state. Historical values are never automatically recalculated.
        </span>
      </div>

      {/* Search & Filters */}
      <DataTableToolbar ariaLabel="Search and filter prediction history">
        <div className="np-search-wrap">
          <Search size={16} className="np-search-icon" aria-hidden="true" />
          <label htmlFor="hist-search-input" className="sr-only">
            Search prediction history by Patient Ref, Prediction ID, or Assessment ID
          </label>
          <input
            id="hist-search-input"
            type="text"
            className="np-search-input"
            placeholder="Search by Patient Ref, Prediction ID, or Assessment ID…"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setCurrentPage(1)
            }}
          />
          {searchTerm && (
            <button
              type="button"
              className="np-clear-search"
              onClick={() => {
                setSearchTerm('')
                setCurrentPage(1)
              }}
              aria-label="Clear history search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="np-filter-group">
          {hasMultipleModels && (
            <div className="np-filter-item">
              <label htmlFor="filter-hist-model" className="np-filter-label">Model:</label>
              <select
                id="filter-hist-model"
                className="np-select-compact"
                value={modelFilter}
                onChange={(e) => {
                  setModelFilter(e.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="ALL">All Models</option>
                {distinctModels.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="np-filter-item">
            <label htmlFor="filter-hist-class" className="np-filter-label">Category:</label>
            <select
              id="filter-hist-class"
              className="np-select-compact"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value)
                setCurrentPage(1)
              }}
            >
              <option value="ALL">All Outcomes</option>
              <option value="POSITIVE">Class 1 (&ge; 0.50 threshold)</option>
              <option value="NEGATIVE">Class 0 (&lt; 0.50 threshold)</option>
              <option value="HIGH_BAND">UI Grouping: &ge; 50%</option>
              <option value="MODERATE_BAND">UI Grouping: 35–49%</option>
              <option value="LOW_BAND">UI Grouping: &lt; 35%</option>
            </select>
          </div>

          <div className="np-filter-item">
            <label htmlFor="filter-hist-date" className="np-filter-label">Date Range:</label>
            <select
              id="filter-hist-date"
              className="np-select-compact"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value)
                setCurrentPage(1)
              }}
            >
              <option value="ALL">All Dates</option>
              <option value="TODAY">Today</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="90D">Last 90 Days</option>
            </select>
          </div>

          <div className="np-filter-item">
            <label htmlFor="filter-hist-sort" className="np-filter-label">Sort:</label>
            <select
              id="filter-hist-sort"
              className="np-select-compact"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="NEWEST">Newest First</option>
              <option value="OLDEST">Oldest First</option>
              <option value="PROB_DESC">Probability: High to Low</option>
              <option value="PROB_ASC">Probability: Low to High</option>
            </select>
          </div>
        </div>
      </DataTableToolbar>

      {/* Active Filter Status */}
      <div className="np-active-filters-bar" aria-live="polite">
        <span className="np-tabular" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
          Showing <strong>{filteredPredictions.length}</strong> archived run{filteredPredictions.length === 1 ? '' : 's'}
        </span>
        {activeFilterChips.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {activeFilterChips.map((chip) => (
              <span key={chip} className="np-filter-chip">
                {chip}
              </span>
            ))}
            <button type="button" className="np-filter-chip-clear" onClick={resetFilters}>
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Prediction History Table & Mobile Cards */}
      <GlassCard style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '1.5rem' }} role="status" aria-label="Loading prediction history">
            <SkeletonBlock height="240px" />
          </div>
        ) : filteredPredictions.length === 0 ? (
          <div style={{ padding: '1.5rem' }}>
            <EmptyState
              icon={Clock}
              title={activeFilterChips.length > 0 ? 'No matching prediction runs found' : 'No Prediction History Recorded Yet'}
              description={
                activeFilterChips.length > 0
                  ? 'Clear search terms or adjust category/date filters to inspect archived model runs.'
                  : 'Executed Logistic Regression evaluations are archived here with probability outputs, thresholds, and timestamps.'
              }
              actions={
                activeFilterChips.length > 0 ? (
                  <SecondaryButton onClick={resetFilters}>Clear Filters</SecondaryButton>
                ) : (
                  <PrimaryButton onClick={() => onNavigate('prediction')}>
                    Launch First Assessment
                  </PrimaryButton>
                )
              }
            />
          </div>
        ) : (
          <>
            <div className="np-desktop-table-wrap">
              <DataTableShell caption="Archived historical model prediction runs" className="np-table-borderless">
                <thead>
                  <tr>
                    <th scope="col">Patient Ref &amp; Log ID</th>
                    <th scope="col">Prediction Date / Time</th>
                    <th scope="col">Est. Probability</th>
                    <th scope="col">Model Classification</th>
                    <th scope="col">Model &amp; Version</th>
                    <th scope="col">Assessment Ref</th>
                    <th scope="col" style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPredictions.map((pred) => {
                    const isPos = pred.predictedClass === 1
                    const probVal = pred.predictedProbability
                    const probPct =
                      probVal !== null && probVal !== undefined
                        ? Math.min(100, Math.max(0, Number(probVal) * 100))
                        : null
                    const thresh = Number(pred.classificationThreshold ?? 0.5).toFixed(2)
                    const isLocalOnly = pred.recordSource === 'local_cache' || pred.recordSource === 'cached_fallback'

                    return (
                      <tr key={pred.id}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            <strong style={{ color: 'var(--text-primary)' }}>
                              {pred.patientReferenceId || 'Unassigned'}
                            </strong>
                            <span className="np-code-chip np-tabular" style={{ alignSelf: 'flex-start' }}>
                              {pred.predictionCode || '—'}
                            </span>
                          </div>
                        </td>
                        <td className="np-tabular" style={{ color: 'var(--text-secondary)', fontSize: '0.79rem' }}>
                          {formatClinicalTimestamp(pred.createdAt, pred.displayCreatedAt)}
                        </td>
                        <td>
                          {probPct !== null ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '88px' }}>
                              <span
                                className="np-tabular"
                                style={{ fontWeight: 700, color: isPos ? 'var(--risk-high)' : 'var(--risk-low)' }}
                              >
                                {probPct.toFixed(1)}%
                              </span>
                              <div style={{ height: '4px', borderRadius: '99px', background: 'var(--bg-secondary)', overflow: 'hidden' }}>
                                <div
                                  style={{
                                    width: `${probPct}%`,
                                    height: '100%',
                                    background: isPos ? 'var(--risk-high)' : 'var(--risk-low)',
                                  }}
                                />
                              </div>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td>
                          {pred.predictedClass !== null && pred.predictedClass !== undefined ? (
                            <StatusBadge tone={isPos ? 'high' : 'low'} dot size="sm">
                              {isPos ? `Class 1 (>= ${thresh})` : `Class 0 (< ${thresh})`}
                            </StatusBadge>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <StatusBadge tone={pred.modelName?.includes('Neural') ? 'violet' : 'cyan'} size="sm">
                              {pred.modelName || '—'}
                            </StatusBadge>
                            {pred.modelVersion && (
                              <span className="np-tabular font-mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                {pred.modelVersion}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          {pred.assessmentCode || pred.patientReferenceId ? (
                            <button
                              type="button"
                              className="np-code-link np-tabular"
                              onClick={() => {
                                if (onSelectAssessment) {
                                  onSelectAssessment(pred.patientReferenceId || pred.assessmentCode)
                                } else {
                                  onNavigate('assessments')
                                }
                              }}
                              title="Inspect linked patient assessment"
                            >
                              {pred.assessmentCode || pred.assessmentId || 'Open'}
                            </button>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="np-row-actions">
                            <button
                              type="button"
                              className="np-action-pill"
                              onClick={() => handleOpenDetails(pred)}
                            >
                              <Eye size={14} aria-hidden="true" />
                              <span>View Stored Result</span>
                            </button>
                            {isLocalOnly && (
                              <button
                                type="button"
                                className="np-action-pill is-danger"
                                onClick={() => setPredictionToDelete(pred)}
                                aria-label={`Remove cached entry ${pred.predictionCode}`}
                                title="Remove cached local entry"
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </DataTableShell>
            </div>

            {/* Mobile Card Layout (< 769px) */}
            <div className="np-record-cards-mobile" aria-label="Prediction history cards">
              {paginatedPredictions.map((pred) => {
                const isPos = pred.predictedClass === 1
                const probPct =
                  pred.predictedProbability !== null && pred.predictedProbability !== undefined
                    ? (Number(pred.predictedProbability) * 100).toFixed(1)
                    : null
                return (
                  <article key={`mh-${pred.id}`} className="np-record-card">
                    <div className="np-record-card-head">
                      <div>
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                          {pred.patientReferenceId || 'Unassigned'}
                        </strong>
                        <div className="np-code-chip np-tabular" style={{ marginTop: '4px', width: 'fit-content' }}>
                          {pred.predictionCode || '—'}
                        </div>
                      </div>
                      <StatusBadge tone={isPos ? 'high' : 'low'} dot size="sm">
                        {isPos ? 'Class 1' : 'Class 0'}
                      </StatusBadge>
                    </div>

                    <div className="np-record-card-grid np-tabular">
                      <div>
                        <span className="pr-summary-label">Recorded</span>
                        <span>{formatClinicalTimestamp(pred.createdAt, pred.displayCreatedAt)}</span>
                      </div>
                      <div>
                        <span className="pr-summary-label">Probability</span>
                        <strong style={{ color: isPos ? 'var(--risk-high)' : 'var(--risk-low)' }}>
                          {probPct !== null ? `${probPct}%` : '—'}
                        </strong>
                      </div>
                      <div>
                        <span className="pr-summary-label">Model</span>
                        <span>{pred.modelName || '—'}</span>
                      </div>
                      <div>
                        <span className="pr-summary-label">Assessment</span>
                        <span>{pred.assessmentCode || '—'}</span>
                      </div>
                    </div>

                    <div className="np-record-card-actions">
                      <SecondaryButton size="sm" onClick={() => handleOpenDetails(pred)}>
                        <Eye size={14} aria-hidden="true" />
                        <span>View Stored Result</span>
                      </SecondaryButton>
                      {(pred.patientReferenceId || pred.assessmentCode) && (
                        <SecondaryButton
                          size="sm"
                          onClick={() => {
                            if (onSelectAssessment) {
                              onSelectAssessment(pred.patientReferenceId || pred.assessmentCode)
                            } else {
                              onNavigate('assessments')
                            }
                          }}
                        >
                          <span>Linked Assessment</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </SecondaryButton>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </>
        )}

        {/* Client-Side Pagination */}
        {!loading && filteredPredictions.length > PAGE_SIZE && (
          <div className="np-pagination">
            <span className="np-tabular">
              Showing {(safePage - 1) * PAGE_SIZE + 1}&ndash;
              {Math.min(safePage * PAGE_SIZE, filteredPredictions.length)} of {filteredPredictions.length} archived runs (Page {safePage} of {totalPages})
            </span>
            <div className="np-page-buttons">
              <button
                type="button"
                className="np-page-btn"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                <button
                  key={pg}
                  type="button"
                  className={`np-page-btn np-tabular ${safePage === pg ? 'is-active' : ''}`}
                  onClick={() => setCurrentPage(pg)}
                >
                  {pg}
                </button>
              ))}
              <button
                type="button"
                className="np-page-btn"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Historical Prediction Detail Modal (Stored Values Only — Never Recalculated) */}
      <ModalDialog
        open={Boolean(selectedPrediction)}
        onClose={() => setSelectedPrediction(null)}
        titleId="pred-details-title"
        maxWidth="720px"
      >
        {selectedPrediction && (
          <>
            <div className="np-modal-header">
              <div>
                <span className="np-modal-kicker">Stored Historical Prediction Record</span>
                <h3 id="pred-details-title" className="np-modal-title np-tabular font-mono">
                  {selectedPrediction.predictionCode || selectedPrediction.id}
                </h3>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                  {selectedPrediction.assessmentCode && (
                    <StatusBadge tone="cyan" size="sm">
                      Assessment: {selectedPrediction.assessmentCode}
                    </StatusBadge>
                  )}
                  <StatusBadge tone="neutral" size="sm">
                    Patient: {selectedPrediction.patientReferenceId || 'Unassigned'}
                  </StatusBadge>
                  {selectedPrediction.modelVersion && (
                    <StatusBadge tone="neutral" size="sm">
                      Version: {selectedPrediction.modelVersion}
                    </StatusBadge>
                  )}
                </div>
              </div>
              <ModalCloseButton onClick={() => setSelectedPrediction(null)} label="Close prediction details" />
            </div>

            <div className="np-modal-body">
              <div className={`pr-classification-badge ${selectedPrediction.predictedClass === 1 ? 'badge-elevated' : 'badge-lower'}`}>
                <span className="pr-status-dot" aria-hidden="true" />
                <div style={{ flex: 1 }}>
                  <div className="pr-badge-title">
                    {selectedPrediction.predictedLabel || 'Classification Recorded'}
                  </div>
                  <div className="pr-badge-sub np-tabular">
                    Archived Estimate:{' '}
                    {selectedPrediction.predictedProbability !== null && selectedPrediction.predictedProbability !== undefined
                      ? `${(Number(selectedPrediction.predictedProbability) * 100).toFixed(2)}%`
                      : '—'}{' '}
                    (Class {selectedPrediction.predictedClass ?? '—'} at threshold{' '}
                    {Number(selectedPrediction.classificationThreshold ?? 0.5).toFixed(2)})
                  </div>
                </div>
              </div>

              <div className="np-surface np-surface-subtle" style={{ padding: '1rem 1.15rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Model Used</div>
                    <strong style={{ fontSize: '0.88rem' }}>{selectedPrediction.modelName || '—'}</strong>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Stored Raw Probability</div>
                    <strong className="np-tabular font-mono" style={{ fontSize: '0.88rem' }}>
                      {selectedPrediction.predictedProbability !== null && selectedPrediction.predictedProbability !== undefined
                        ? Number(selectedPrediction.predictedProbability).toFixed(4)
                        : '—'}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Recorded Timestamp</div>
                    <strong className="np-tabular" style={{ fontSize: '0.84rem' }}>
                      {formatClinicalTimestamp(selectedPrediction.createdAt, selectedPrediction.displayCreatedAt)}
                    </strong>
                  </div>
                </div>
              </div>

              {selectedPrediction.inputs && Object.keys(selectedPrediction.inputs).length > 0 ? (
                <div className="np-surface np-surface-subtle" style={{ padding: '1rem 1.15rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                    <strong style={{ fontSize: '0.9rem' }}>Captured Local Input Snapshot</strong>
                    <SecondaryButton size="sm" onClick={() => setShowInputParams((v) => !v)}>
                      {showInputParams ? 'Hide Biomarkers' : 'View Biomarkers'}
                    </SecondaryButton>
                  </div>
                  {showInputParams && (
                    <div className="pr-inputs-summary-grid" style={{ marginTop: '0.85rem', paddingTop: '0.85rem' }}>
                      {[
                        ['Age', `${selectedPrediction.inputs.age} yrs`],
                        ['Ejection Fraction', `${selectedPrediction.inputs.ejection_fraction}%`],
                        ['Serum Creatinine', `${selectedPrediction.inputs.serum_creatinine} mg/dL`],
                        ['Serum Sodium', `${selectedPrediction.inputs.serum_sodium} mEq/L`],
                        ['Platelets', `${Number(selectedPrediction.inputs.platelets).toLocaleString()} cells/µL`],
                        ['CPK', `${selectedPrediction.inputs.creatinine_phosphokinase} mcg/L`],
                        ['Sex', selectedPrediction.inputs.sex === 1 ? 'Male (1)' : 'Female (0)'],
                        ['Anaemia', selectedPrediction.inputs.anaemia === 1 ? 'Yes (1)' : 'No (0)'],
                        ['Diabetes', selectedPrediction.inputs.diabetes === 1 ? 'Yes (1)' : 'No (0)'],
                        ['High BP', selectedPrediction.inputs.high_blood_pressure === 1 ? 'Yes (1)' : 'No (0)'],
                        ['Smoking', selectedPrediction.inputs.smoking === 1 ? 'Yes (1)' : 'No (0)'],
                      ].map(([lbl, val]) => (
                        <div className="pr-summary-cell" key={lbl}>
                          <span className="pr-summary-label">{lbl}</span>
                          <span className="pr-summary-val np-tabular">{val}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="np-history-notice-box" role="note">
                  <Info size={16} style={{ color: 'var(--accent-cyan)', flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                  <div>
                    <strong>Historical Payload Scope:</strong> The archived backend prediction log stores probability, classification, threshold, model version, and timestamps, but omits per-feature log-odds breakdowns and raw input snapshots. This record is displayed verbatim without re-running inference; open the linked Patient Assessment to inspect saved biomarkers or launch a new evaluation.
                  </div>
                </div>
              )}

              {selectedPrediction.predictedProbability !== null &&
                selectedPrediction.predictedProbability !== undefined && (
                  <PatientSupportCard probability={selectedPrediction.predictedProbability} />
                )}

              <div className="pr-disclaimer-banner" role="note">
                <Info size={16} style={{ color: 'var(--accent-cyan)', flexShrink: 0, marginTop: '2px' }} />
                <p>
                  Archived estimate from an educational ML prototype (`0.50` threshold). Does not reflect subsequent clinical updates or represent a medical diagnosis.
                </p>
              </div>
            </div>

            <div className="np-modal-footer">
              <SecondaryButton onClick={() => setSelectedPrediction(null)}>Close</SecondaryButton>
              {(selectedPrediction.patientReferenceId || selectedPrediction.assessmentCode) && (
                <PrimaryButton
                  onClick={() => {
                    const target = selectedPrediction.patientReferenceId || selectedPrediction.assessmentCode
                    setSelectedPrediction(null)
                    if (onSelectAssessment) onSelectAssessment(target)
                    else onNavigate('assessments')
                  }}
                >
                  <span>Inspect Linked Assessment</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </PrimaryButton>
              )}
            </div>
          </>
        )}
      </ModalDialog>

      {/* Local-Only Cache Entry Delete Dialog */}
      <ModalDialog
        open={Boolean(predictionToDelete)}
        onClose={() => setPredictionToDelete(null)}
        titleId="confirm-pred-del-title"
        role="alertdialog"
        maxWidth="440px"
      >
        {predictionToDelete && (
          <>
            <div className="np-modal-body" style={{ textAlign: 'center', paddingTop: '2rem' }}>
              <div
                style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  background: 'var(--risk-high-bg)',
                  border: '1px solid var(--risk-high-border)',
                  color: 'var(--risk-high)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto',
                }}
                aria-hidden="true"
              >
                <Trash2 size={22} />
              </div>
              <h3 id="confirm-pred-del-title" style={{ margin: '0.35rem 0 0', fontSize: '1.1rem' }}>
                Remove Cached Entry {predictionToDelete.predictionCode}?
              </h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                This removes only the local browser cache entry. Server prediction audit logs cannot be deleted.
              </p>
            </div>
            <div className="np-modal-footer" style={{ justifyContent: 'center' }}>
              <SecondaryButton onClick={() => setPredictionToDelete(null)}>Cancel</SecondaryButton>
              <DangerButton onClick={handleConfirmDeleteLocal}>Remove Local Entry</DangerButton>
            </div>
          </>
        )}
      </ModalDialog>
    </div>
  )
}
