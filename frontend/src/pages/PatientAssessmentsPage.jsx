import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ClipboardList,
  Database,
  Edit3,
  Eye,
  History,
  Info,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import {
  deleteAssessment,
  fetchBackendAssessmentById,
  getAssessments,
  mutateBackendAssessment,
  queryBackendAssessments,
  saveAssessment,
} from '../services/assessmentStore.js'
import {
  formatClinicalDateShort,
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

const PAGE_LIMIT = 10

export default function PatientAssessmentsPage({
  doctorUser,
  onNavigate,
  onSelectForPrediction,
  onNavigateToHistory,
  initialSearch = '',
}) {
  const scope = getDoctorCacheScope(doctorUser)
  const [searchInput, setSearchInput] = useState(initialSearch || '')
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch || '')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [modelFilter, setModelFilter] = useState('ALL')
  const [dateFilter, setDateFilter] = useState('ALL')
  const [sortOrder, setSortOrder] = useState('NEWEST')
  const [serverPage, setServerPage] = useState(1)

  const cacheKey = buildSwrKey(
    scope,
    `assessments_p${serverPage}_l${PAGE_LIMIT}_q${debouncedSearch.trim()}`
  )
  const initialCache = useMemo(() => readSwrCache(cacheKey), [cacheKey])

  const [assessments, setAssessments] = useState(() => initialCache.data?.records || [])
  const [dataSource, setDataSource] = useState(() =>
    initialCache.hit ? initialCache.data?.source || 'api' : 'loading'
  )
  const [hasMore, setHasMore] = useState(() => Boolean(initialCache.data?.hasMore))
  const [totalCount, setTotalCount] = useState(() => initialCache.data?.totalCount ?? null)
  const [loading, setLoading] = useState(!initialCache.hit)
  const [refreshing, setRefreshing] = useState(false)
  const [apiError, setApiError] = useState('')
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  const [selectedRecord, setSelectedRecord] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [recordToDelete, setRecordToDelete] = useState(null)
  const [editFormData, setEditFormData] = useState({})
  const [editErrors, setEditErrors] = useState({})
  const [mutationPending, setMutationPending] = useState(false)
  const [mutationError, setMutationError] = useState('')

  const requestSeqRef = useRef(0)
  const abortRef = useRef(null)
  const activeScopeRef = useRef(scope)

  useEffect(() => {
    activeScopeRef.current = scope
  }, [scope])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadRecords = useCallback(
    async ({ page = serverPage, query = debouncedSearch, isManualRefresh = false } = {}) => {
      if (abortRef.current) {
        abortRef.current.abort()
      }
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
      abortRef.current = controller
      const seq = ++requestSeqRef.current
      const reqScope = scope

      if (isManualRefresh) setRefreshing(true)
      else setLoading((prev) => prev || assessments.length === 0)
      setApiError('')

      const res = await queryBackendAssessments({
        page,
        limit: PAGE_LIMIT,
        search: query,
        includeSummary: page === 1 && !query.trim(),
        doctorScope: reqScope,
        signal: controller?.signal,
      })

      if (res.aborted || seq !== requestSeqRef.current || activeScopeRef.current !== reqScope) return

      if (res.ok) {
        setAssessments(res.records)
        setDataSource('api')
        setHasMore(res.hasMore)
        if (res.totalCount !== null) setTotalCount(res.totalCount)
        writeSwrCache(
          buildSwrKey(reqScope, `assessments_p${page}_l${PAGE_LIMIT}_q${query.trim()}`),
          {
            records: res.records,
            source: 'api',
            hasMore: res.hasMore,
            totalCount: res.totalCount,
          }
        )
      } else {
        setApiError(res.errorMessage || 'Unable to load live assessments.')
        const authDenied =
          res.source === 'auth_error' || res.httpStatus === 401 || res.httpStatus === 403
        if (!authDenied && res.records.length > 0 && res.source === 'cached_fallback') {
          setAssessments(res.records)
          setDataSource('cached_fallback')
          setHasMore(false)
        } else {
          setAssessments([])
          setDataSource('error')
          setHasMore(false)
        }
      }

      setLoading(false)
      setRefreshing(false)
    },
    [serverPage, debouncedSearch, scope, assessments.length]
  )

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => {
      if (active) void loadRecords({ page: serverPage, query: debouncedSearch })
    })
    return () => {
      active = false
      if (abortRef.current) abortRef.current.abort()
    }
  }, [serverPage, debouncedSearch, loadRecords])

  const visibleModelOptions = useMemo(() => {
    const models = new Set(assessments.map((r) => r.model).filter(Boolean))
    return Array.from(models)
  }, [assessments])

  const filteredRecords = useMemo(() => {
    const q = searchInput.trim().toLowerCase()
    const list = assessments.filter((rec) => {
      const matchesLocalQuery =
        !q ||
        (rec.patientReferenceId && rec.patientReferenceId.toLowerCase().includes(q)) ||
        (rec.assessmentCode && rec.assessmentCode.toLowerCase().includes(q))

      const matchesModel =
        modelFilter === 'ALL' ||
        (modelFilter === 'NONE' && !rec.model) ||
        rec.model === modelFilter

      const band = resolveRecordProbabilityBand(rec.predictedProbability)
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'POSITIVE' && rec.predictedClass === 1) ||
        (statusFilter === 'NEGATIVE' && rec.predictedClass === 0) ||
        (statusFilter === 'PENDING' && (rec.predictedClass === null || rec.predictedClass === undefined)) ||
        band === statusFilter

      const matchesDate = matchesDateWindow(rec.createdAt, dateFilter)

      return matchesLocalQuery && matchesModel && matchesStatus && matchesDate
    })

    return [...list].sort((a, b) => {
      if (sortOrder === 'OLDEST') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
      }
      if (sortOrder === 'PROB_DESC') {
        return Number(b.predictedProbability ?? -1) - Number(a.predictedProbability ?? -1)
      }
      if (sortOrder === 'PROB_ASC') {
        const pa = a.predictedProbability ?? 999
        const pb = b.predictedProbability ?? 999
        return Number(pa) - Number(pb)
      }
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    })
  }, [assessments, searchInput, modelFilter, statusFilter, dateFilter, sortOrder])

  const handleViewDetails = async (record) => {
    setSelectedRecord(record)
    setDetailError('')
    setIsEditing(false)
    setIsCreating(false)

    if (record?.recordSource === 'api' && record.id) {
      setDetailLoading(true)
      const detailRes = await fetchBackendAssessmentById(record.id)
      setDetailLoading(false)
      if (detailRes.ok && detailRes.record) {
        setSelectedRecord(detailRes.record)
      } else if (!detailRes.aborted && detailRes.errorMessage) {
        setDetailError(detailRes.errorMessage)
      }
    }
  }

  const handleStartEdit = (record) => {
    setSelectedRecord(record)
    setMutationError('')
    setEditFormData({
      patientReferenceId: record.patientReferenceId || '',
      age: record.age ?? '',
      anaemia: Number(record.anaemia ?? 0),
      creatinine_phosphokinase: record.creatinine_phosphokinase ?? '',
      diabetes: Number(record.diabetes ?? 0),
      ejection_fraction: record.ejection_fraction ?? '',
      high_blood_pressure: Number(record.high_blood_pressure ?? 0),
      platelets: record.platelets ?? '',
      serum_creatinine: record.serum_creatinine ?? '',
      serum_sodium: record.serum_sodium ?? '',
      sex: Number(record.sex ?? 1),
      smoking: Number(record.smoking ?? 0),
    })
    setEditErrors({})
    setIsEditing(true)
    setIsCreating(false)
  }

  const handleStartCreate = () => {
    setSelectedRecord(null)
    setMutationError('')
    setEditFormData({
      patientReferenceId: '',
      age: '60',
      anaemia: 0,
      creatinine_phosphokinase: '250',
      diabetes: 0,
      ejection_fraction: '38',
      high_blood_pressure: 0,
      platelets: '260000',
      serum_creatinine: '1.1',
      serum_sodium: '137',
      sex: 1,
      smoking: 0,
    })
    setEditErrors({})
    setIsEditing(false)
    setIsCreating(true)
  }

  const validateEditForm = () => {
    const errors = {}
    if (!editFormData.patientReferenceId || !editFormData.patientReferenceId.trim()) {
      errors.patientReferenceId = 'Patient Reference ID is required (e.g. PT-2026-001).'
    }

    const rules = [
      ['age', 1, 130, 'Age must be between 1 and 130 years'],
      ['creatinine_phosphokinase', 1, 10000, 'CPK must be between 1 and 10,000'],
      ['ejection_fraction', 1, 100, 'EF must be between 1% and 100%'],
      ['platelets', 1, 1500000, 'Platelets must be between 1 and 1,500,000'],
      ['serum_creatinine', 0.1, 25, 'Creatinine must be between 0.1 and 25 mg/dL'],
      ['serum_sodium', 50, 200, 'Sodium must be between 50 and 200 mEq/L'],
    ]

    rules.forEach(([field, min, max, msg]) => {
      const val = Number(editFormData[field])
      if (editFormData[field] === '' || Number.isNaN(val) || val < min || val > max) {
        errors[field] = msg
      }
    })

    setEditErrors(errors)
    return Object.keys(errors).length === 0
  }

  const buildBackendPayload = () => ({
    patient_reference_id: editFormData.patientReferenceId.trim(),
    age: Number(editFormData.age),
    anaemia: Number(editFormData.anaemia),
    creatinine_phosphokinase: Number(editFormData.creatinine_phosphokinase),
    diabetes: Number(editFormData.diabetes),
    ejection_fraction: Number(editFormData.ejection_fraction),
    high_blood_pressure: Number(editFormData.high_blood_pressure),
    platelets: Number(editFormData.platelets),
    serum_creatinine: Number(editFormData.serum_creatinine),
    serum_sodium: Number(editFormData.serum_sodium),
    sex: Number(editFormData.sex),
    smoking: Number(editFormData.smoking),
  })

  const handleSaveForm = async (e) => {
    e.preventDefault()
    if (!validateEditForm()) return
    setMutationPending(true)
    setMutationError('')

    try {
      const hasToken =
        typeof localStorage !== 'undefined' &&
        Boolean(localStorage.getItem('cardiopredict_access_token'))

      if (hasToken && (isCreating || selectedRecord?.recordSource === 'api')) {
        const saved = await mutateBackendAssessment(
          isCreating ? 'POST' : 'PUT',
          selectedRecord?.id,
          buildBackendPayload()
        )
        invalidateSwrResource(scope)
        setIsCreating(false)
        setIsEditing(false)
        setSelectedRecord(saved)
        void loadRecords({ page: 1, query: debouncedSearch, isManualRefresh: true })
      } else {
        const saved = saveAssessment(
          {
            ...(isCreating ? {} : selectedRecord),
            ...editFormData,
          },
          scope
        )
        invalidateSwrResource(scope)
        setIsCreating(false)
        setIsEditing(false)
        setSelectedRecord(saved)
        if (dataSource !== 'api') {
          setAssessments(getAssessments(scope))
        }
      }
    } catch (err) {
      setMutationError(err?.message || 'Unable to save assessment changes.')
    } finally {
      setMutationPending(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!recordToDelete) return
    setMutationPending(true)
    setMutationError('')

    try {
      const hasToken =
        typeof localStorage !== 'undefined' &&
        Boolean(localStorage.getItem('cardiopredict_access_token'))

      if (hasToken && recordToDelete.recordSource === 'api') {
        await mutateBackendAssessment('DELETE', recordToDelete.id)
        invalidateSwrResource(scope)
        if (selectedRecord?.id === recordToDelete.id) setSelectedRecord(null)
        setRecordToDelete(null)
        void loadRecords({ page: serverPage, query: debouncedSearch, isManualRefresh: true })
      } else {
        deleteAssessment(recordToDelete.id, scope)
        invalidateSwrResource(scope)
        if (selectedRecord?.id === recordToDelete.id) setSelectedRecord(null)
        setRecordToDelete(null)
        setAssessments((prev) => prev.filter((item) => item.id !== recordToDelete.id))
      }
    } catch (err) {
      setMutationError(err?.message || 'Unable to delete assessment record.')
    } finally {
      setMutationPending(false)
    }
  }

  const resetAllFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setModelFilter('ALL')
    setStatusFilter('ALL')
    setDateFilter('ALL')
    setSortOrder('NEWEST')
    setServerPage(1)
  }

  const activeFilterChips = []
  if (searchInput.trim()) activeFilterChips.push(`Search: "${searchInput.trim()}"`)
  if (statusFilter !== 'ALL') activeFilterChips.push(`Outcome: ${statusFilter}`)
  if (modelFilter !== 'ALL') activeFilterChips.push(`Model: ${modelFilter}`)
  if (dateFilter !== 'ALL') activeFilterChips.push(`Window: ${dateFilter}`)

  const totalServerPages =
    totalCount !== null && !debouncedSearch.trim() && totalCount > 0
      ? Math.ceil(totalCount / PAGE_LIMIT)
      : null

  return (
    <div className="np-page-shell">
      <PageHeader
        badge={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Database size={12} aria-hidden="true" />
            <span>
              {dataSource === 'cached_fallback'
                ? 'Cached Local Fallback (Not Confirmed Live)'
                : 'Clinical Assessment Registry'}
            </span>
          </span>
        }
        badgeTone={dataSource === 'cached_fallback' ? 'moderate' : 'cyan'}
        badgeDot
        title="Patient Assessments"
        description="Browse, filter, inspect, and manage saved 11-biomarker patient assessment records and their associated prediction snapshots."
        meta={
          <div className="np-toolbar-meta-row np-tabular">
            {totalCount !== null && (
              <StatusBadge tone="neutral" size="sm">
                Total Saved Records: {totalCount}
              </StatusBadge>
            )}
            <StatusBadge tone="neutral" size="sm">
              Page {serverPage}
              {totalServerPages ? ` of ${totalServerPages}` : ''}
            </StatusBadge>
          </div>
        }
        actions={
          <div className="np-btn-group-inline">
            {onNavigateToHistory && (
              <SecondaryButton size="sm" onClick={() => onNavigateToHistory('')}>
                <History size={15} aria-hidden="true" />
                <span>Prediction History</span>
              </SecondaryButton>
            )}
            <SecondaryButton
              size="sm"
              onClick={() => void loadRecords({ page: serverPage, query: debouncedSearch, isManualRefresh: true })}
              disabled={refreshing || loading}
              aria-label="Refresh assessment records"
            >
              <RefreshCw size={15} className={refreshing ? 'np-btn-spinner' : ''} aria-hidden="true" />
              <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
            </SecondaryButton>
            <SecondaryButton size="sm" onClick={handleStartCreate}>
              <ClipboardList size={15} aria-hidden="true" />
              <span>Log Profile Only</span>
            </SecondaryButton>
            <PrimaryButton onClick={() => onNavigate('prediction')}>
              <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>New Assessment</span>
            </PrimaryButton>
          </div>
        }
      />

      {dataSource === 'cached_fallback' && (
        <div className="np-records-banner is-cached" role="status">
          <AlertTriangle size={16} style={{ color: 'var(--risk-moderate)', flexShrink: 0 }} aria-hidden="true" />
          <div>
            <strong>Showing Cached Local Fallback Records:</strong> Live assessment API data could not be loaded{apiError ? ` (${apiError})` : ''}. Displayed entries come from browser cache and may not reflect current server state.
          </div>
        </div>
      )}

      {apiError && dataSource !== 'cached_fallback' && (
        <ErrorState
          title="Unable to Load Patient Assessments"
          message={apiError}
          onRetry={() => void loadRecords({ page: serverPage, query: debouncedSearch, isManualRefresh: true })}
        />
      )}

      {/* Search & Filter Toolbar */}
      <DataTableToolbar ariaLabel="Search and filter patient assessments">
        <div className="np-search-wrap">
          <Search size={16} className="np-search-icon" aria-hidden="true" />
          <label htmlFor="asm-patient-search" className="sr-only">
            Search assessments by Patient Reference ID
          </label>
          <input
            id="asm-patient-search"
            type="text"
            className="np-search-input"
            placeholder="Search by Patient Reference ID (e.g. PT-2026-001)…"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value)
              setServerPage(1)
            }}
          />
          {searchInput && (
            <button
              type="button"
              className="np-clear-search"
              onClick={() => {
                setSearchInput('')
                setDebouncedSearch('')
                setServerPage(1)
              }}
              aria-label="Clear assessment search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="np-filter-group">
          <div className="np-filter-item">
            <label htmlFor="filter-outcome" className="np-filter-label">Status / Grouping:</label>
            <select
              id="filter-outcome"
              className="np-select-compact"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All Records</option>
              <option value="POSITIVE">Elevated Cutoff (&ge; 0.50 / Class 1)</option>
              <option value="NEGATIVE">Lower Cutoff (&lt; 0.50 / Class 0)</option>
              <option value="PENDING">Not Yet Evaluated</option>
              <option value="HIGH_BAND">UI Grouping: &ge; 50%</option>
              <option value="MODERATE_BAND">UI Grouping: 35–49%</option>
              <option value="LOW_BAND">UI Grouping: &lt; 35%</option>
            </select>
          </div>

          <div className="np-filter-item">
            <label htmlFor="filter-asm-date" className="np-filter-label">Date:</label>
            <select
              id="filter-asm-date"
              className="np-select-compact"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            >
              <option value="ALL">All Dates</option>
              <option value="TODAY">Today</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
            </select>
          </div>

          {visibleModelOptions.length > 0 && (
            <div className="np-filter-item">
              <label htmlFor="filter-model" className="np-filter-label">Model:</label>
              <select
                id="filter-model"
                className="np-select-compact"
                value={modelFilter}
                onChange={(e) => setModelFilter(e.target.value)}
              >
                <option value="ALL">All Models</option>
                {visibleModelOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
                <option value="NONE">Not Evaluated</option>
              </select>
            </div>
          )}

          <div className="np-filter-item">
            <label htmlFor="filter-asm-sort" className="np-filter-label">Sort:</label>
            <select
              id="filter-asm-sort"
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

      {/* Active Filter Indicators & Screen-Reader Announcement */}
      <div className="np-active-filters-bar" aria-live="polite">
        <span className="np-tabular" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
          Showing <strong>{filteredRecords.length}</strong> record{filteredRecords.length === 1 ? '' : 's'}
          {dataSource === 'api' && !debouncedSearch.trim() ? ` on page ${serverPage}` : ''}
          {(statusFilter !== 'ALL' || dateFilter !== 'ALL' || modelFilter !== 'ALL')
            ? ' (status/date/model filters apply to the loaded page)'
            : ''}
        </span>
        {activeFilterChips.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {activeFilterChips.map((chip) => (
              <span key={chip} className="np-filter-chip">
                {chip}
              </span>
            ))}
            <button type="button" className="np-filter-chip-clear" onClick={resetAllFilters}>
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Assessments Table & Mobile Card Adapter */}
      <GlassCard style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '1.5rem' }} role="status" aria-label="Loading patient assessments">
            <SkeletonBlock height="240px" />
          </div>
        ) : filteredRecords.length === 0 ? (
          <div style={{ padding: '1.5rem' }}>
            <EmptyState
              icon={ClipboardList}
              title={activeFilterChips.length > 0 ? 'No matching assessments found' : 'No Patient Assessments Recorded Yet'}
              description={
                activeFilterChips.length > 0
                  ? 'No records matched your current search or filter settings on this page. Clear filters or check another page.'
                  : 'Assessments saved during clinical risk evaluations or logged manually appear here.'
              }
              actions={
                activeFilterChips.length > 0 ? (
                  <SecondaryButton onClick={resetAllFilters}>
                    Clear Filters
                  </SecondaryButton>
                ) : (
                  <PrimaryButton onClick={() => onNavigate('prediction')}>
                    New Assessment
                  </PrimaryButton>
                )
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop / Tablet Data Table */}
            <div className="np-desktop-table-wrap">
              <DataTableShell caption="Patient assessment records and latest prediction snapshots" className="np-table-borderless">
                <thead>
                  <tr>
                    <th scope="col">Patient Ref &amp; ID</th>
                    <th scope="col">Assessment Date</th>
                    <th scope="col">Baseline Summary</th>
                    <th scope="col">Est. Probability</th>
                    <th scope="col">Classification &amp; Status</th>
                    <th scope="col">Model</th>
                    <th scope="col" style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((rec) => {
                    const hasProb = rec.predictedProbability !== null && rec.predictedProbability !== undefined
                    const hasClass = rec.predictedClass !== null && rec.predictedClass !== undefined
                    const isElevated = rec.predictedClass === 1
                    const probPct = hasProb ? Math.min(100, Math.max(0, Number(rec.predictedProbability) * 100)) : null

                    return (
                      <tr key={rec.id}>
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                            <strong style={{ color: 'var(--text-primary)' }}>
                              {rec.patientReferenceId || 'Unassigned'}
                            </strong>
                            <span className="np-code-chip np-tabular" style={{ alignSelf: 'flex-start' }}>
                              {rec.assessmentCode || '—'}
                            </span>
                          </div>
                        </td>
                        <td className="np-tabular" style={{ color: 'var(--text-secondary)' }}>
                          {formatClinicalDateShort(rec.createdAt, rec.displayCreatedAt)}
                        </td>
                        <td className="np-tabular" style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                          {rec.age ?? '—'} yrs &bull; {rec.sex === 1 ? 'Male' : rec.sex === 0 ? 'Female' : '—'} &bull; EF {rec.ejection_fraction ?? '—'}%
                        </td>
                        <td>
                          {probPct !== null ? (
                            <span
                              className="np-tabular"
                              style={{
                                fontWeight: 700,
                                color: isElevated ? 'var(--risk-high)' : 'var(--risk-low)',
                              }}
                            >
                              {probPct.toFixed(1)}%
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td>
                          {hasClass ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <StatusBadge tone={isElevated ? 'high' : 'low'} dot size="sm">
                                {isElevated ? 'Class 1 (>= 0.50)' : 'Class 0 (< 0.50)'}
                              </StatusBadge>
                              {rec.isPredictionStale && (
                                <StatusBadge tone="moderate" size="sm">
                                  Modified
                                </StatusBadge>
                              )}
                            </div>
                          ) : (
                            <StatusBadge tone="neutral" size="sm">
                              Pending Evaluation
                            </StatusBadge>
                          )}
                        </td>
                        <td>
                          {rec.model ? (
                            <StatusBadge tone="cyan" size="sm">
                              {rec.model}
                            </StatusBadge>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="np-row-actions">
                            <button
                              type="button"
                              className="np-action-pill"
                              onClick={() => void handleViewDetails(rec)}
                            >
                              <Eye size={14} aria-hidden="true" />
                              <span>View Details</span>
                            </button>
                            {onNavigateToHistory && (
                              <button
                                type="button"
                                className="np-action-pill"
                                onClick={() => onNavigateToHistory(rec.patientReferenceId || rec.assessmentCode || '')}
                                title="Open associated prediction history"
                                aria-label={`View history for ${rec.patientReferenceId || rec.assessmentCode}`}
                              >
                                <History size={14} aria-hidden="true" />
                              </button>
                            )}
                            <button
                              type="button"
                              className="np-action-pill"
                              onClick={() => {
                                if (onSelectForPrediction) onSelectForPrediction(rec)
                                onNavigate('prediction')
                              }}
                              title="Evaluate or re-run in Risk Assessment form"
                              aria-label={`Evaluate ${rec.patientReferenceId || rec.assessmentCode}`}
                            >
                              <Activity size={14} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="np-action-pill"
                              onClick={() => handleStartEdit(rec)}
                              aria-label={`Edit ${rec.assessmentCode}`}
                            >
                              <Edit3 size={14} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="np-action-pill is-danger"
                              onClick={() => setRecordToDelete(rec)}
                              aria-label={`Delete ${rec.assessmentCode}`}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </DataTableShell>
            </div>

            {/* Mobile Card View (< 769px) */}
            <div className="np-record-cards-mobile" aria-label="Patient assessment cards">
              {filteredRecords.map((rec) => {
                const hasProb = rec.predictedProbability !== null && rec.predictedProbability !== undefined
                const hasClass = rec.predictedClass !== null && rec.predictedClass !== undefined
                const isElevated = rec.predictedClass === 1
                const probPct = hasProb ? (Number(rec.predictedProbability) * 100).toFixed(1) : null

                return (
                  <article key={`m-${rec.id}`} className="np-record-card">
                    <div className="np-record-card-head">
                      <div>
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                          {rec.patientReferenceId || 'Unassigned'}
                        </strong>
                        <div className="np-code-chip np-tabular" style={{ marginTop: '4px', width: 'fit-content' }}>
                          {rec.assessmentCode || '—'}
                        </div>
                      </div>
                      {hasClass ? (
                        <StatusBadge tone={isElevated ? 'high' : 'low'} dot size="sm">
                          {isElevated ? 'Class 1' : 'Class 0'}
                        </StatusBadge>
                      ) : (
                        <StatusBadge tone="neutral" size="sm">Pending</StatusBadge>
                      )}
                    </div>

                    <div className="np-record-card-grid np-tabular">
                      <div>
                        <span className="pr-summary-label">Date</span>
                        <span>{formatClinicalDateShort(rec.createdAt, rec.displayCreatedAt)}</span>
                      </div>
                      <div>
                        <span className="pr-summary-label">Probability</span>
                        <strong style={{ color: isElevated ? 'var(--risk-high)' : 'var(--risk-low)' }}>
                          {probPct !== null ? `${probPct}%` : '—'}
                        </strong>
                      </div>
                      <div>
                        <span className="pr-summary-label">Vitals</span>
                        <span>{rec.age ?? '—'}y &bull; EF {rec.ejection_fraction ?? '—'}%</span>
                      </div>
                      <div>
                        <span className="pr-summary-label">Model</span>
                        <span>{rec.model || '—'}</span>
                      </div>
                    </div>

                    <div className="np-record-card-actions">
                      <SecondaryButton size="sm" onClick={() => void handleViewDetails(rec)}>
                        <Eye size={14} aria-hidden="true" />
                        <span>Details</span>
                      </SecondaryButton>
                      <SecondaryButton
                        size="sm"
                        onClick={() => {
                          if (onSelectForPrediction) onSelectForPrediction(rec)
                          onNavigate('prediction')
                        }}
                      >
                        <Activity size={14} aria-hidden="true" />
                        <span>Evaluate</span>
                      </SecondaryButton>
                      {onNavigateToHistory && (
                        <SecondaryButton
                          size="sm"
                          onClick={() => onNavigateToHistory(rec.patientReferenceId || rec.assessmentCode || '')}
                        >
                          <History size={14} aria-hidden="true" />
                          <span>History</span>
                        </SecondaryButton>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          </>
        )}

        {/* Server Pagination Footer (Backend page/limit contract) */}
        {!loading && dataSource === 'api' && (serverPage > 1 || hasMore || assessments.length > 0) && (
          <div className="np-pagination">
            <span className="np-tabular">
              Page {serverPage}
              {totalServerPages ? ` of ${totalServerPages}` : ''} &bull; Loaded {assessments.length} server record{assessments.length === 1 ? '' : 's'}
            </span>
            <div className="np-page-buttons">
              <button
                type="button"
                className="np-page-btn"
                disabled={serverPage <= 1 || loading || refreshing}
                onClick={() => setServerPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="np-page-btn is-active np-tabular" aria-current="page">
                {serverPage}
              </span>
              <button
                type="button"
                className="np-page-btn"
                disabled={!hasMore || loading || refreshing}
                onClick={() => setServerPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Assessment Detail Modal */}
      <ModalDialog
        open={Boolean(selectedRecord && !isEditing && !isCreating)}
        onClose={() => setSelectedRecord(null)}
        titleId="asm-details-title"
        maxWidth="760px"
      >
        {selectedRecord && (
          <>
            <div className="np-modal-header">
              <div>
                <span className="np-modal-kicker">Assessment Record Details</span>
                <h3 id="asm-details-title" className="np-modal-title np-tabular font-mono">
                  {selectedRecord.assessmentCode || selectedRecord.id}
                </h3>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                  <StatusBadge tone="cyan" size="sm">
                    Patient: {selectedRecord.patientReferenceId || 'Unassigned'}
                  </StatusBadge>
                  <StatusBadge tone="neutral" size="sm">
                    Recorded: {formatClinicalTimestamp(selectedRecord.createdAt, selectedRecord.displayCreatedAt)}
                  </StatusBadge>
                  {selectedRecord.updatedAt && selectedRecord.updatedAt !== selectedRecord.createdAt && (
                    <StatusBadge tone="neutral" size="sm">
                      Updated: {formatClinicalTimestamp(selectedRecord.updatedAt)}
                    </StatusBadge>
                  )}
                </div>
              </div>
              <ModalCloseButton onClick={() => setSelectedRecord(null)} label="Close details" />
            </div>

            <div className="np-modal-body">
              {detailLoading && (
                <div role="status" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Verifying latest record from clinical server…
                </div>
              )}

              {detailError && (
                <div className="alert-banner warning" role="alert">
                  <AlertTriangle size={16} style={{ color: 'var(--risk-moderate)', flexShrink: 0 }} />
                  <span>{detailError}</span>
                </div>
              )}

              {selectedRecord.isPredictionStale && (
                <div className="alert-banner warning" role="alert">
                  <AlertTriangle size={17} style={{ color: 'var(--risk-moderate)', flexShrink: 0 }} />
                  <div>
                    <strong>Parameters Modified Locally:</strong> Re-run risk evaluation to compute an updated model output.
                  </div>
                </div>
              )}

              <div>
                <h4 style={{ margin: '0 0 0.6rem', fontSize: '0.84rem', fontWeight: 700, color: 'var(--accent-cyan)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Quantitative Clinical Inputs
                </h4>
                <div className="pr-inputs-summary-grid" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
                  {[
                    { k: 'Age', v: selectedRecord.age !== undefined && selectedRecord.age !== null ? `${selectedRecord.age} years` : '—' },
                    { k: 'Ejection Fraction', v: selectedRecord.ejection_fraction !== undefined && selectedRecord.ejection_fraction !== null ? `${selectedRecord.ejection_fraction}%` : '—' },
                    { k: 'Serum Creatinine', v: selectedRecord.serum_creatinine !== undefined && selectedRecord.serum_creatinine !== null ? `${selectedRecord.serum_creatinine} mg/dL` : '—' },
                    { k: 'Serum Sodium', v: selectedRecord.serum_sodium !== undefined && selectedRecord.serum_sodium !== null ? `${selectedRecord.serum_sodium} mEq/L` : '—' },
                    { k: 'Platelets', v: selectedRecord.platelets !== undefined && selectedRecord.platelets !== null ? `${Number(selectedRecord.platelets).toLocaleString()} cells/µL` : '—' },
                    { k: 'CPK Enzyme', v: selectedRecord.creatinine_phosphokinase !== undefined && selectedRecord.creatinine_phosphokinase !== null ? `${Number(selectedRecord.creatinine_phosphokinase).toLocaleString()} mcg/L` : '—' },
                  ].map((item) => (
                    <div key={item.k} className="pr-summary-cell">
                      <span className="pr-summary-label">{item.k}</span>
                      <span className="pr-summary-val np-tabular">{item.v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ margin: '0 0 0.6rem', fontSize: '0.84rem', fontWeight: 700, color: 'var(--accent-cyan)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Binary &amp; Demographic Indicators
                </h4>
                <div className="pr-inputs-summary-grid" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
                  {[
                    { k: 'Biological Sex', v: selectedRecord.sex === 1 ? 'Male (1)' : selectedRecord.sex === 0 ? 'Female (0)' : '—' },
                    { k: 'Anaemia', v: selectedRecord.anaemia === 1 ? 'Present (1)' : selectedRecord.anaemia === 0 ? 'Absent (0)' : '—' },
                    { k: 'Diabetes', v: selectedRecord.diabetes === 1 ? 'Yes (1)' : selectedRecord.diabetes === 0 ? 'No (0)' : '—' },
                    { k: 'High Blood Pressure', v: selectedRecord.high_blood_pressure === 1 ? 'Yes (1)' : selectedRecord.high_blood_pressure === 0 ? 'No (0)' : '—' },
                    { k: 'Smoking History', v: selectedRecord.smoking === 1 ? 'Yes (1)' : selectedRecord.smoking === 0 ? 'No (0)' : '—' },
                  ].map((item) => (
                    <div key={item.k} className="pr-summary-cell">
                      <span className="pr-summary-label">{item.k}</span>
                      <span className="pr-summary-val">{item.v}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="np-surface np-surface-subtle" style={{ padding: '1rem 1.15rem' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                  Associated Prediction Snapshot
                </div>
                {selectedRecord.model ? (
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Model</div>
                      <strong style={{ fontSize: '0.9rem' }}>{selectedRecord.model}</strong>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Classification (0.50 cutoff)</div>
                      <StatusBadge tone={selectedRecord.predictedClass === 1 ? 'high' : 'low'} dot size="sm">
                        {selectedRecord.predictedLabel || (selectedRecord.predictedClass === 1 ? 'Class 1' : 'Class 0')}
                      </StatusBadge>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Estimated Probability</div>
                      <strong className="np-tabular font-mono" style={{ fontSize: '1.1rem', color: selectedRecord.predictedClass === 1 ? 'var(--risk-high)' : 'var(--risk-low)' }}>
                        {selectedRecord.predictedProbability !== null && selectedRecord.predictedProbability !== undefined
                          ? `${(selectedRecord.predictedProbability * 100).toFixed(1)}%`
                          : '—'}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Not yet evaluated. Open in Patient Risk Assessment to run the Logistic Regression model.
                  </p>
                )}
              </div>

              <div className="pr-disclaimer-banner" role="note">
                <Info size={16} style={{ color: 'var(--accent-cyan)', flexShrink: 0, marginTop: '2px' }} />
                <p>
                  Model probability outputs represent educational cohort statistical estimates and do not constitute confirmed diagnoses.
                </p>
              </div>
            </div>

            <div className="np-modal-footer">
              <SecondaryButton onClick={() => setSelectedRecord(null)}>Close</SecondaryButton>
              {onNavigateToHistory && (
                <SecondaryButton
                  onClick={() => {
                    const target = selectedRecord.patientReferenceId || selectedRecord.assessmentCode || ''
                    setSelectedRecord(null)
                    onNavigateToHistory(target)
                  }}
                >
                  <History size={15} aria-hidden="true" />
                  <span>Open History</span>
                </SecondaryButton>
              )}
              <SecondaryButton onClick={() => handleStartEdit(selectedRecord)}>Edit Parameters</SecondaryButton>
              <PrimaryButton
                onClick={() => {
                  if (onSelectForPrediction) onSelectForPrediction(selectedRecord)
                  onNavigate('prediction')
                }}
              >
                <span>Open in Risk Assessment</span>
                <ArrowRight size={15} aria-hidden="true" />
              </PrimaryButton>
            </div>
          </>
        )}
      </ModalDialog>

      {/* Create / Edit Modal */}
      <ModalDialog
        open={isEditing || isCreating}
        onClose={() => {
          setIsEditing(false)
          setIsCreating(false)
        }}
        titleId="asm-form-title"
        maxWidth="680px"
      >
        <div className="np-modal-header">
          <div>
            <span className="np-modal-kicker">
              {isCreating ? 'New Clinical Assessment' : 'Edit Assessment Record'}
            </span>
            <h3 id="asm-form-title" className="np-modal-title">
              {isCreating ? 'Record Patient Parameters' : `Editing ${selectedRecord?.assessmentCode}`}
            </h3>
          </div>
          <ModalCloseButton
            onClick={() => {
              setIsEditing(false)
              setIsCreating(false)
            }}
            label="Close form"
          />
        </div>

        <form onSubmit={handleSaveForm} noValidate style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
          <div className="np-modal-body">
            {mutationError && (
              <div className="alert-banner warning" role="alert">
                <AlertTriangle size={16} style={{ color: 'var(--risk-high)', flexShrink: 0 }} />
                <span>{mutationError}</span>
              </div>
            )}

            <div className="np-field">
              <div className="np-field-label-row">
                <label className="np-field-label" htmlFor="edit-patient-ref">
                  Patient Reference ID <span className="np-req-mark">*</span>
                </label>
                <span className="np-field-unit">e.g. PT-2026-001</span>
              </div>
              <input
                id="edit-patient-ref"
                type="text"
                className={`np-input ${editErrors.patientReferenceId ? 'has-error' : ''}`}
                placeholder="e.g. PT-2026-001"
                value={editFormData.patientReferenceId || ''}
                onChange={(e) => setEditFormData({ ...editFormData, patientReferenceId: e.target.value })}
              />
              {editErrors.patientReferenceId && <span className="np-field-error">{editErrors.patientReferenceId}</span>}
            </div>

            <div className="assessment-grid-two">
              {[
                { key: 'age', label: 'Age', unit: 'years', id: 'edit-age' },
                { key: 'ejection_fraction', label: 'Ejection Fraction', unit: '%', id: 'edit-ef' },
                { key: 'serum_creatinine', label: 'Serum Creatinine', unit: 'mg/dL', id: 'edit-creat' },
                { key: 'serum_sodium', label: 'Serum Sodium', unit: 'mEq/L', id: 'edit-sod' },
                { key: 'platelets', label: 'Platelets', unit: 'cells/µL', id: 'edit-plat' },
                { key: 'creatinine_phosphokinase', label: 'CPK Enzyme', unit: 'mcg/L', id: 'edit-cpk' },
              ].map((f) => (
                <div className="np-field" key={f.key}>
                  <div className="np-field-label-row">
                    <label className="np-field-label" htmlFor={f.id}>
                      {f.label} <span className="np-req-mark">*</span>
                    </label>
                    <span className="np-field-unit">{f.unit}</span>
                  </div>
                  <input
                    id={f.id}
                    type="number"
                    step="any"
                    className={`np-input ${editErrors[f.key] ? 'has-error' : ''}`}
                    value={editFormData[f.key] ?? ''}
                    onChange={(e) => setEditFormData({ ...editFormData, [f.key]: e.target.value })}
                  />
                  {editErrors[f.key] && <span className="np-field-error">{editErrors[f.key]}</span>}
                </div>
              ))}
            </div>

            <div className="assessment-grid-two">
              {[
                { key: 'sex', label: 'Biological Sex', opt0: 'Female (0)', opt1: 'Male (1)' },
                { key: 'anaemia', label: 'Anaemia', opt0: 'No (0)', opt1: 'Yes (1)' },
                { key: 'diabetes', label: 'Diabetes', opt0: 'No (0)', opt1: 'Yes (1)' },
                { key: 'high_blood_pressure', label: 'High Blood Pressure', opt0: 'No (0)', opt1: 'Yes (1)' },
                { key: 'smoking', label: 'Smoking History', opt0: 'No (0)', opt1: 'Yes (1)' },
              ].map((b) => (
                <div className="np-field" key={b.key}>
                  <span className="np-field-label">{b.label} *</span>
                  <div className={`segmented-toggle ${editFormData[b.key] === 1 ? 'pos-right' : 'pos-left'}`}>
                    <div className="segmented-sliding-glider" aria-hidden="true" />
                    <button
                      type="button"
                      className={`toggle-btn ${editFormData[b.key] === 0 ? 'active' : ''}`}
                      onClick={() => setEditFormData({ ...editFormData, [b.key]: 0 })}
                    >
                      {b.opt0}
                    </button>
                    <button
                      type="button"
                      className={`toggle-btn ${editFormData[b.key] === 1 ? 'active' : ''}`}
                      onClick={() => setEditFormData({ ...editFormData, [b.key]: 1 })}
                    >
                      {b.opt1}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="np-modal-footer">
            <SecondaryButton
              onClick={() => {
                setIsEditing(false)
                setIsCreating(false)
              }}
            >
              Cancel
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={mutationPending}>
              {mutationPending ? 'Saving…' : isCreating ? 'Save New Record' : 'Save Changes'}
            </PrimaryButton>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Confirmation AlertDialog */}
      <ModalDialog
        open={Boolean(recordToDelete)}
        onClose={() => setRecordToDelete(null)}
        titleId="confirm-delete-title"
        role="alertdialog"
        maxWidth="440px"
      >
        {recordToDelete && (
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
              <h3 id="confirm-delete-title" style={{ margin: '0.35rem 0 0', fontSize: '1.1rem' }}>
                Delete Assessment {recordToDelete.assessmentCode}?
              </h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {recordToDelete.recordSource === 'api'
                  ? 'This permanently removes the assessment record from the clinical database. This action cannot be undone.'
                  : 'This permanently removes the cached local assessment record from browser storage.'}
              </p>
              {mutationError && (
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--risk-high)' }}>{mutationError}</p>
              )}
            </div>
            <div className="np-modal-footer" style={{ justifyContent: 'center' }}>
              <SecondaryButton onClick={() => setRecordToDelete(null)}>Cancel</SecondaryButton>
              <DangerButton onClick={() => void handleConfirmDelete()} disabled={mutationPending}>
                {mutationPending ? 'Deleting…' : 'Delete Record'}
              </DangerButton>
            </div>
          </>
        )}
      </ModalDialog>
    </div>
  )
}
