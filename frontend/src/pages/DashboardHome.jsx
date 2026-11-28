import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { motion } from 'motion/react'
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  Clock,
  FilePlus2,
  Gauge,
  HeartHandshake,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
} from 'lucide-react'
import { authorizedFetch } from '../apiConfig.js'
import { getAssessments, getPredictions } from '../services/assessmentStore.js'
import {
  buildSwrKey,
  getDoctorCacheScope,
  readSwrCache,
  writeSwrCache,
} from '../utils/swrCache.js'
import { prefetchRoute } from '../utils/prefetch.js'
import {
  DataTableShell,
  EmptyState,
  ErrorState,
  GlassCard,
  MetricCard,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
  SegmentedTabs,
  SkeletonBlock,
  StatusBadge,
  WorkflowCard,
} from '../components/ui/index.js'

const WORKFLOW_STEPS = [
  {
    step: 1,
    title: 'Enter Clinical Biomarkers',
    description: 'Record demographics, laboratory assays, and comorbidity history across 11 baseline input features.',
    actionLabel: 'Open Input Form',
    target: 'prediction',
    icon: FilePlus2,
  },
  {
    step: 2,
    title: 'Execute Risk Assessment',
    description: 'Validate every biomarker threshold and submit securely to the production Logistic Regression pipeline.',
    actionLabel: 'Run Evaluation',
    target: 'prediction',
    icon: Activity,
  },
  {
    step: 3,
    title: 'Review Risk Estimates',
    description: 'Inspect predicted mortality risk percentage relative to the 0.50 decision boundary and review audit logs.',
    actionLabel: 'View History',
    target: 'history',
    icon: Gauge,
  },
  {
    step: 4,
    title: 'Understand Contributing Factors',
    description: 'Examine ranked patient-specific feature contributions computed from standardized Logistic Regression weights.',
    actionLabel: 'Inspect Factors',
    target: 'prediction',
    icon: BarChart3,
  },
  {
    step: 5,
    title: 'Patient Support and Guidance',
    description: 'Access structured six-domain preventive cardiology checklists and export customized patient education PDFs.',
    actionLabel: 'Counselling Guide',
    target: 'counselling',
    icon: HeartHandshake,
  },
  {
    step: 6,
    title: 'Biomarker Guide',
    description: 'Verify cohort normal ranges, laboratory units, and variable definitions from the UCI heart failure study.',
    actionLabel: 'Open Guide',
    target: 'parameters',
    icon: BookOpen,
  },
]

const ACTIVITY_RANGE_OPTIONS = [
  { id: '7d', label: 'Latest 7 Days' },
  { id: '14d', label: 'Up to 14 Days' },
]

function formatShortDay(dayStr) {
  try {
    const d = new Date(`${dayStr}T00:00:00Z`)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  } catch {
    return dayStr
  }
}

function formatTableDate(dateStr) {
  if (!dateStr) return '—'
  try {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return String(dateStr)
  }
}

function getTimeGreeting(dateObj) {
  const h = dateObj.getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function buildAnalyticsFromRecords(assessmentsList, predictionsList, remoteStats, timelineWindow = 7) {
  const totalAssessments = remoteStats?.total_assessments ?? assessmentsList.length
  const totalPredictions = remoteStats?.total_predictions ?? predictionsList.length
  const elevatedCount =
    remoteStats?.class_1_predictions ??
    predictionsList.filter((p) => Number(p.predictedClass ?? p.predicted_class) === 1).length

  const probs = predictionsList
    .map((p) => Number(p.predictedProbability ?? p.predicted_probability))
    .filter((n) => Number.isFinite(n))

  const avgRiskPct = probs.length > 0 ? (probs.reduce((a, b) => a + b, 0) / probs.length) * 100 : null

  // Stratified bands matching CardioPredict RiskIndicator thresholds (<35%, 35–49.9%, >=50%)
  const lowBand = probs.filter((p) => p < 0.35).length
  const modBand = probs.filter((p) => p >= 0.35 && p < 0.5).length
  const highBand = probs.filter((p) => p >= 0.5).length

  // Count distinct recorded patient reference identifiers & pending evaluations
  const patientRefSet = new Set()
  let pendingAssessments = 0
  assessmentsList.forEach((a) => {
    const ref = (a.patient_reference || a.patient_reference_id || a.patientReferenceId || '').trim()
    if (ref) patientRefSet.add(ref)
    if (a.predicted_class === null || a.predicted_class === undefined) {
      if (a.predictedClass === null || a.predictedClass === undefined) {
        pendingAssessments += 1
      }
    }
  })

  // Activity by actual recorded date
  const dateCounts = new Map()
  const addDatePoint = (iso, kind) => {
    if (!iso) return
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return
    const dayKey = d.toISOString().slice(0, 10)
    const cur = dateCounts.get(dayKey) || { date: dayKey, assessments: 0, predictions: 0 }
    if (kind === 'asm') cur.assessments += 1
    else cur.predictions += 1
    dateCounts.set(dayKey, cur)
  }

  assessmentsList.forEach((a) => addDatePoint(a.createdAt || a.created_at, 'asm'))
  predictionsList.forEach((p) => addDatePoint(p.createdAt || p.created_at, 'pred'))

  const sortedTimeline = Array.from(dateCounts.values()).sort((a, b) => a.date.localeCompare(b.date))
  const timeline = sortedTimeline.slice(-timelineWindow)

  const periodLabel =
    timeline.length >= 2
      ? `${formatShortDay(timeline[0].date)} – ${formatShortDay(timeline[timeline.length - 1].date)}`
      : timeline.length === 1
        ? formatShortDay(timeline[0].date)
        : 'No records'

  return {
    totalAssessments,
    totalPredictions,
    elevatedCount,
    avgRiskPct,
    avgSampleCount: probs.length,
    lowBand,
    modBand,
    highBand,
    totalProbs: probs.length,
    distinctPatientsCount: patientRefSet.size,
    pendingAssessments,
    totalActiveDays: sortedTimeline.length,
    timeline,
    periodLabel,
  }
}

export default function DashboardHome({ doctorUser, onNavigate }) {
  const cleanDoctorName = (doctorUser?.name || doctorUser?.full_name || 'Doctor')
    .replace(/^Dr\.\s*Dr\.\s*/i, 'Dr. ')
    .replace(/^Dr\.\s*Dr\b/i, 'Dr. ')

  const cleanRole = doctorUser?.role || 'Attending Physician'
  const cleanSpecialty = doctorUser?.specialty || null
  const cleanLicense = doctorUser?.licenseNumber || doctorUser?.license_number || null

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  )

  const [greeting, setGreeting] = useState('Welcome back')
  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) setGreeting(getTimeGreeting(new Date()))
    })
    return () => {
      active = false
    }
  }, [])

  const doctorScope = getDoctorCacheScope(doctorUser)
  const activeScopeRef = useRef(doctorScope)
  const requestSeqRef = useRef(0)
  useEffect(() => {
    activeScopeRef.current = doctorScope
  }, [doctorScope])

  const cacheKey = buildSwrKey(doctorScope, 'dashboard_overview_v2')
  const cachedEntry = useMemo(() => readSwrCache(cacheKey), [cacheKey])

  const [stats, setStats] = useState(cachedEntry.data?.stats || null)
  const [recentAssessments, setRecentAssessments] = useState(cachedEntry.data?.recentAsms || [])
  const [recentPredictions, setRecentPredictions] = useState(cachedEntry.data?.recentPreds || [])
  const [allAssessments, setAllAssessments] = useState(cachedEntry.data?.allAsms || [])
  const [allPredictions, setAllPredictions] = useState(cachedEntry.data?.allPreds || [])
  const [loading, setLoading] = useState(!cachedEntry.hit)
  const [refreshing, setRefreshing] = useState(false)
  const [syncError, setSyncError] = useState(null)
  const [dataSourceMode, setDataSourceMode] = useState(cachedEntry.hit ? 'cached' : 'loading')
  const [timelineRange, setTimelineRange] = useState('7d')
  const [activeDay, setActiveDay] = useState(null)

  const buildLocalFallback = useCallback((reqScope) => {
    const localAsms = getAssessments(reqScope)
    const localPreds = getPredictions(reqScope)
    const c1 = localPreds.filter((p) => Number(p.predictedClass) === 1).length
    const c0 = localPreds.length - c1
    return {
      stats: {
        total_assessments: localAsms.length,
        total_predictions: localPreds.length,
        class_0_predictions: c0,
        class_1_predictions: c1,
      },
      recentAsms: localAsms.slice(0, 5).map((a) => ({
        assessment_id: a.assessmentCode || a.id,
        patient_reference: a.patientReferenceId,
        created_at: a.createdAt,
        prediction_count: a.predictedProbability !== null && a.predictedProbability !== undefined ? 1 : 0,
      })),
      recentPreds: localPreds.slice(0, 5).map((p) => ({
        prediction_id: p.predictionCode || p.id,
        assessment_id: p.assessmentCode || p.assessmentId || '—',
        patient_reference: p.patientReferenceId || null,
        model_name: p.modelName,
        predicted_class: p.predictedClass,
        predicted_probability: p.predictedProbability,
        created_at: p.createdAt,
      })),
      allAsms: localAsms,
      allPreds: localPreds,
    }
  }, [])

  const loadDashboard = useCallback(
    async ({ manualRefresh = false } = {}) => {
      const reqScope = doctorScope
      const reqKey = cacheKey
      const seq = ++requestSeqRef.current
      await Promise.resolve()

      const token =
        typeof localStorage !== 'undefined'
          ? localStorage.getItem('cardiopredict_access_token')
          : null

      if (!token || !reqScope || reqScope === 'anon') {
        if (seq !== requestSeqRef.current || activeScopeRef.current !== reqScope) return
        setDataSourceMode('error')
        setSyncError('Physician authentication is required to view live dashboard records.')
        setStats(null)
        setRecentAssessments([])
        setRecentPredictions([])
        setAllAssessments([])
        setAllPredictions([])
        setLoading(false)
        setRefreshing(false)
        return
      }

      if (manualRefresh) {
        setRefreshing(true)
      }
      setSyncError(null)
      const fallback = buildLocalFallback(reqScope)

      try {
        const results = await Promise.allSettled([
          authorizedFetch('/dashboard/summary'),
          authorizedFetch('/dashboard/recent-assessments'),
          authorizedFetch('/dashboard/recent-predictions'),
          authorizedFetch('/api/assessments?limit=100'),
          authorizedFetch('/api/history'),
        ])

        if (seq !== requestSeqRef.current || activeScopeRef.current !== reqScope) return

        const [summaryRes, recentAsmRes, recentPredRes, fullAsmRes, historyRes] = results.map((r) =>
          r.status === 'fulfilled' ? r.value : null
        )

        const authDenied = [summaryRes, recentAsmRes, recentPredRes, fullAsmRes, historyRes].some(
          (r) => r && (r.status === 401 || r.status === 403)
        )
        if (authDenied) {
          setDataSourceMode('error')
          setSyncError(
            'Your clinical session expired or was unauthorized. Sign in again to access patient telemetry.'
          )
          setStats(null)
          setRecentAssessments([])
          setRecentPredictions([])
          setAllAssessments([])
          setAllPredictions([])
          return
        }

        const summaryOk = Boolean(summaryRes?.ok)
        const remoteStats = summaryOk ? await summaryRes.json() : null
        const remoteAsms = recentAsmRes?.ok ? await recentAsmRes.json() : null
        const remotePreds = recentPredRes?.ok ? await recentPredRes.json() : null
        const remoteFullAsms = fullAsmRes?.ok ? await fullAsmRes.json() : null
        const remoteHistory = historyRes?.ok ? await historyRes.json() : null

        if (seq !== requestSeqRef.current || activeScopeRef.current !== reqScope) return

        const isLiveApi = summaryOk || Array.isArray(remoteFullAsms)
        if (!isLiveApi) {
          setDataSourceMode('local-fallback')
          setSyncError(
            'Unable to reach the telemetry server right now. Showing local session storage data where available.'
          )
        } else {
          setDataSourceMode('live')
        }

        const resolvedPayload = isLiveApi
          ? {
              stats: remoteStats || {
                total_assessments: Array.isArray(remoteFullAsms) ? remoteFullAsms.length : 0,
                total_predictions: Array.isArray(remoteHistory) ? remoteHistory.length : 0,
                class_0_predictions: Array.isArray(remoteHistory)
                  ? remoteHistory.filter((p) => Number(p.predicted_class) === 0).length
                  : 0,
                class_1_predictions: Array.isArray(remoteHistory)
                  ? remoteHistory.filter((p) => Number(p.predicted_class) === 1).length
                  : 0,
              },
              recentAsms: Array.isArray(remoteAsms) ? remoteAsms.slice(0, 5) : [],
              recentPreds: Array.isArray(remotePreds) ? remotePreds.slice(0, 5) : [],
              allAsms: Array.isArray(remoteFullAsms) ? remoteFullAsms : [],
              allPreds: Array.isArray(remoteHistory) ? remoteHistory : [],
            }
          : fallback

        writeSwrCache(reqKey, resolvedPayload)
        setStats(resolvedPayload.stats)
        setRecentAssessments(resolvedPayload.recentAsms)
        setRecentPredictions(resolvedPayload.recentPreds)
        setAllAssessments(resolvedPayload.allAsms)
        setAllPredictions(resolvedPayload.allPreds)
      } catch (err) {
        if (seq !== requestSeqRef.current || activeScopeRef.current !== reqScope) return
        console.warn('Dashboard data fetch notice:', err)
        setDataSourceMode('local-fallback')
        setSyncError('Connection interrupted while syncing clinical metrics. Displaying local workspace cache.')
        setStats(fallback.stats)
        setRecentAssessments(fallback.recentAsms)
        setRecentPredictions(fallback.recentPreds)
        setAllAssessments(fallback.allAsms)
        setAllPredictions(fallback.allPreds)
      } finally {
        if (seq === requestSeqRef.current && activeScopeRef.current === reqScope) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [buildLocalFallback, cacheKey, doctorScope]
  )

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) void loadDashboard()
    })
    return () => {
      active = false
    }
  }, [loadDashboard])

  const analytics = useMemo(
    () => buildAnalyticsFromRecords(allAssessments, allPredictions, stats, timelineRange === '14d' ? 14 : 7),
    [allAssessments, allPredictions, stats, timelineRange]
  )

  // Lookup permitted patient references and friendly codes for Recent Predictions
  const lookupMaps = useMemo(() => {
    const refByAsmId = new Map()
    const codeByAsmId = new Map()
    const predMetaById = new Map()

    allAssessments.forEach((a) => {
      const id = String(a.assessment_id || a.id || '')
      const ref = a.patient_reference || a.patient_reference_id || a.patientReferenceId || null
      const code = a.assessment_code || a.assessmentCode || null
      if (id && ref) refByAsmId.set(id, ref)
      if (id && code) codeByAsmId.set(id, code)
    })

    allPredictions.forEach((p) => {
      const pid = String(p.id || p.prediction_id || p.predictionCode || '')
      const ref = p.patient_reference_id || p.patientReferenceId || refByAsmId.get(String(p.assessment_id || '')) || null
      const pCode = p.prediction_code || p.predictionCode || null
      if (pid) predMetaById.set(pid, { patientRef: ref, predictionCode: pCode })
    })

    return { refByAsmId, codeByAsmId, predMetaById }
  }, [allAssessments, allPredictions])

  const maxSeriesBarVal = useMemo(() => {
    const vals = analytics.timeline.flatMap((t) => [t.assessments, t.predictions])
    return Math.max(1, ...vals)
  }, [analytics.timeline])

  const selectedDayRecord = useMemo(() => {
    if (analytics.timeline.length === 0) return null
    if (activeDay) {
      const found = analytics.timeline.find((t) => t.date === activeDay)
      if (found) return found
    }
    return analytics.timeline[analytics.timeline.length - 1]
  }, [analytics.timeline, activeDay])

  return (
    <div className="np-page-shell">
      {/* 1. Neural Pulse Obsidian Hero Panel */}
      <section className="np-hero-card" aria-label="Doctor Workspace Overview">
        <div className="np-hero-ecg-bg" aria-hidden="true">
          <svg className="np-hero-ecg-svg" viewBox="0 0 600 120" fill="none">
            <path
              d="M0 64 L90 64 Q105 56 120 64 L148 64 L160 78 L173 16 L186 102 L198 54 L212 64 Q232 42 254 64 L350 64 Q365 56 380 64 L408 64 L420 78 L433 16 L446 102 L458 54 L472 64 Q492 42 514 64 L600 64"
              stroke="var(--accent-cyan)"
              strokeOpacity="0.45"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M0 64 L90 64 Q105 56 120 64 L148 64 L160 78 L173 16 L186 102 L198 54 L212 64 Q232 42 254 64 L350 64 Q365 56 380 64 L408 64 L420 78 L433 16 L446 102 L458 54 L472 64 Q492 42 514 64 L600 64"
              stroke="var(--accent-cyan)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="np-hero-ecg-sweep"
            />
          </svg>
        </div>

        <div className="np-hero-content">
          <div className="np-hero-meta-row">
            <StatusBadge tone="cyan" dot size="sm">
              {cleanRole} &bull; {todayFormatted}
            </StatusBadge>
            {cleanSpecialty && (
              <span className="np-hero-meta-pill">
                <Stethoscope size={13} aria-hidden="true" />
                <span>{cleanSpecialty}</span>
              </span>
            )}
            {cleanLicense && (
              <span className="np-hero-meta-pill np-tabular">
                Reg #{cleanLicense}
              </span>
            )}
            <StatusBadge tone={dataSourceMode === 'local-fallback' ? 'moderate' : 'neutral'} size="sm">
              {dataSourceMode === 'local-fallback' ? 'Local Storage Fallback' : 'Session Telemetry'}
            </StatusBadge>
          </div>

          <h2 className="np-hero-welcome">Your Clinical Workspace</h2>
          <p className="np-hero-doctor-line">
            {greeting}, {cleanDoctorName}
          </p>
          <p className="np-hero-desc">
            Record baseline biomarkers, run Logistic Regression mortality risk assessments, inspect patient-specific factor contributions, and share preventive cardiology education from one workspace.
          </p>
          <p className="np-hero-disclaimer">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Educational decision-support prototype only; model estimates do not replace clinical diagnosis.</span>
          </p>
        </div>

        <div className="np-hero-actions">
          <PrimaryButton
            size="lg"
            onClick={() => onNavigate('prediction')}
            onMouseEnter={() => prefetchRoute('prediction')}
            onFocus={() => prefetchRoute('prediction')}
          >
            <Activity size={17} strokeWidth={2.2} aria-hidden="true" />
            <span>Make Prediction</span>
          </PrimaryButton>
          <SecondaryButton
            size="lg"
            onClick={() => onNavigate('assessments')}
            onMouseEnter={() => prefetchRoute('assessments')}
            onFocus={() => prefetchRoute('assessments')}
          >
            <ClipboardList size={17} strokeWidth={2} aria-hidden="true" />
            <span>Patient Assessments</span>
          </SecondaryButton>
          <SecondaryButton
            size="lg"
            onClick={() => onNavigate('history')}
            onMouseEnter={() => prefetchRoute('history')}
            onFocus={() => prefetchRoute('history')}
          >
            <Clock size={17} strokeWidth={2} aria-hidden="true" />
            <span>History</span>
          </SecondaryButton>
        </div>
      </section>

      {syncError && (
        <ErrorState
          title="Telemetry Sync Notice"
          message={syncError}
          onRetry={() => void loadDashboard({ manualRefresh: true })}
          retryDisabled={refreshing}
        />
      )}

      {/* 2. Real Clinical Activity Overview */}
      <section aria-label="Clinical Activity Statistics">
        <SectionHeader
          kicker="Session Telemetry"
          title="Clinical Activity Overview"
          subtitle="Computed strictly from your recorded patient assessments and Logistic Regression evaluations."
          actions={
            <>
              <StatusBadge tone="neutral" size="sm">
                <ShieldCheck size={13} aria-hidden="true" />
                <span>Model: Logistic Regression (t = 0.50)</span>
              </StatusBadge>
              <SecondaryButton
                size="sm"
                loading={refreshing}
                onClick={() => void loadDashboard({ manualRefresh: true })}
                aria-label="Refresh dashboard statistics"
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Refresh</span>
              </SecondaryButton>
            </>
          }
        />

        <div className="np-metrics-grid">
          <MetricCard
            index={0}
            label="Total Assessments"
            value={loading ? '—' : analytics.totalAssessments}
            subtext={
              analytics.distinctPatientsCount > 0
                ? `${analytics.distinctPatientsCount} unique patient reference IDs`
                : 'Patient biomarker profiles stored'
            }
            periodLabel={
              analytics.pendingAssessments > 0
                ? `${analytics.pendingAssessments} pending run`
                : 'All time'
            }
            icon={ClipboardList}
            accent="cyan"
            loading={loading}
          />
          <MetricCard
            index={1}
            label="Risk Evaluations"
            value={loading ? '—' : analytics.totalPredictions}
            subtext="Logistic Regression evaluations logged"
            periodLabel={analytics.periodLabel}
            icon={Activity}
            accent="blue"
            loading={loading}
          />
          <MetricCard
            index={2}
            label="Average Predicted Risk"
            value={analytics.avgRiskPct !== null ? `${analytics.avgRiskPct.toFixed(1)}%` : '—'}
            subtext={
              analytics.avgSampleCount > 0
                ? `Mean estimate across ${analytics.avgSampleCount} runs`
                : 'No model runs recorded yet'
            }
            periodLabel={analytics.avgSampleCount > 0 ? `N = ${analytics.avgSampleCount}` : 'Pending'}
            icon={Gauge}
            accent="violet"
            loading={loading}
          />
          <MetricCard
            index={3}
            label="Elevated Estimates"
            value={loading ? '—' : analytics.elevatedCount}
            subtext="Outputs >= 0.50 threshold (not diagnosis)"
            periodLabel={
              analytics.totalPredictions > 0
                ? `${Math.round((analytics.elevatedCount / analytics.totalPredictions) * 100)}% of runs`
                : 'Class 1'
            }
            icon={SlidersHorizontal}
            accent={analytics.elevatedCount > 0 ? 'moderate' : 'low'}
            loading={loading}
          />
        </div>
      </section>

      {/* 3. Analytics Visualizations (Strictly Database-Driven) */}
      <section className="np-analytics-split" aria-label="Assessment Activity and Risk Distribution">
        {/* Activity Over Time */}
        <GlassCard className="np-analytics-card">
          <div className="np-panel-header">
            <div>
              <h3 className="np-panel-title">Assessment Activity Over Time</h3>
              <p className="np-panel-subtitle">
                Recorded assessments and evaluations grouped by session date ({analytics.periodLabel})
              </p>
            </div>
            <div className="np-act-header-actions">
              {analytics.totalActiveDays > 7 && (
                <SegmentedTabs
                  ariaLabel="Activity chart date window"
                  items={ACTIVITY_RANGE_OPTIONS}
                  value={timelineRange}
                  onChange={setTimelineRange}
                />
              )}
              <StatusBadge tone="neutral" size="sm">
                {analytics.timeline.length > 0 ? `${analytics.timeline.length} active day(s)` : 'No dates'}
              </StatusBadge>
            </div>
          </div>

          {loading ? (
            <SkeletonBlock height="180px" />
          ) : analytics.timeline.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No Timeline Activity Yet"
              description="Activity charts populate automatically from real timestamps once you record assessments or run predictions."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="np-act-legend" aria-label="Activity series legend">
                <span className="np-act-legend-item">
                  <span className="np-act-legend-swatch np-act-swatch-asm" aria-hidden="true" />
                  <span>Assessments Logged</span>
                </span>
                <span className="np-act-legend-item">
                  <span className="np-act-legend-swatch np-act-swatch-pred" aria-hidden="true" />
                  <span>Risk Evaluations</span>
                </span>
              </div>

              <div className="np-act-chart-shell">
                <div className="np-act-yaxis np-tabular" aria-hidden="true">
                  <span>{maxSeriesBarVal}</span>
                  <span>{Math.ceil(maxSeriesBarVal / 2)}</span>
                  <span>0</span>
                </div>

                <div className="np-act-plot">
                  <div className="np-act-gridlines" aria-hidden="true">
                    <span className="np-act-gridline" />
                    <span className="np-act-gridline" />
                    <span className="np-act-gridline" />
                    <span className="np-act-gridline" />
                  </div>

                  <div
                    className="np-act-bars-row"
                    style={{ gridTemplateColumns: `repeat(${analytics.timeline.length}, minmax(0, 1fr))` }}
                    role="img"
                    aria-label="Grouped column chart showing assessments logged and risk evaluations per active date"
                  >
                    {analytics.timeline.map((bucket, bIdx) => {
                      const asmPct = bucket.assessments > 0 ? Math.max(4, Math.round((bucket.assessments / maxSeriesBarVal) * 100)) : 0
                      const predPct = bucket.predictions > 0 ? Math.max(4, Math.round((bucket.predictions / maxSeriesBarVal) * 100)) : 0
                      const total = bucket.assessments + bucket.predictions
                      const isSelected = selectedDayRecord?.date === bucket.date
                      const isHovered = activeDay === bucket.date
                      const edgeClass =
                        bIdx === 0
                          ? 'is-edge-start'
                          : bIdx === analytics.timeline.length - 1
                            ? 'is-edge-end'
                            : ''

                      return (
                        <button
                          key={bucket.date}
                          type="button"
                          className={`np-act-bar-col ${isSelected ? 'is-selected' : ''}`}
                          onMouseEnter={() => setActiveDay(bucket.date)}
                          onMouseLeave={() => setActiveDay(null)}
                          onFocus={() => setActiveDay(bucket.date)}
                          onClick={() => setActiveDay(bucket.date)}
                          aria-label={`${formatShortDay(bucket.date)}: ${bucket.assessments} assessments, ${bucket.predictions} evaluations`}
                          aria-pressed={isSelected}
                        >
                          {isHovered && (
                            <div className={`np-act-tooltip np-tabular ${edgeClass}`} role="tooltip">
                              <div style={{ fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '2px' }}>
                                {formatShortDay(bucket.date)} ({bucket.date})
                              </div>
                              <div>Assessments: <strong>{bucket.assessments}</strong></div>
                              <div>Evaluations: <strong>{bucket.predictions}</strong></div>
                              <div style={{ marginTop: '2px', borderTop: '1px solid var(--border-subtle)', paddingTop: '2px' }}>
                                Total Events: <strong>{total}</strong>
                              </div>
                            </div>
                          )}

                          <div className="np-act-bar-pair">
                            <motion.span
                              className="np-act-bar-asm"
                              initial={{ scaleY: 0 }}
                              animate={{ scaleY: 1 }}
                              transition={{
                                duration: 0.32,
                                delay: Math.min(bIdx * 0.035, 0.22),
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              style={{
                                height: `${asmPct}%`,
                                minHeight: bucket.assessments > 0 ? '4px' : '0px',
                                transformOrigin: 'bottom',
                              }}
                            />
                            <motion.span
                              className="np-act-bar-pred"
                              initial={{ scaleY: 0 }}
                              animate={{ scaleY: 1 }}
                              transition={{
                                duration: 0.34,
                                delay: Math.min(bIdx * 0.035 + 0.03, 0.24),
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              style={{
                                height: `${predPct}%`,
                                minHeight: bucket.predictions > 0 ? '4px' : '0px',
                                transformOrigin: 'bottom',
                              }}
                            />
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  <div
                    className="np-act-xrow"
                    style={{ gridTemplateColumns: `repeat(${analytics.timeline.length}, minmax(0, 1fr))` }}
                  >
                    {analytics.timeline.map((bucket) => (
                      <span key={bucket.date} className="np-act-xlabel np-tabular">
                        {formatShortDay(bucket.date)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {selectedDayRecord && (
                <div className="np-act-readout np-tabular" aria-live="polite">
                  <span className="np-act-readout-item">
                    <strong>{formatShortDay(selectedDayRecord.date)}</strong>
                    <span>({selectedDayRecord.date})</span>
                  </span>
                  <span className="np-act-readout-item">
                    <span className="np-act-legend-swatch np-act-swatch-asm" aria-hidden="true" />
                    <span>Assessments: <strong>{selectedDayRecord.assessments}</strong></span>
                  </span>
                  <span className="np-act-readout-item">
                    <span className="np-act-legend-swatch np-act-swatch-pred" aria-hidden="true" />
                    <span>Evaluations: <strong>{selectedDayRecord.predictions}</strong></span>
                  </span>
                </div>
              )}
            </div>
          )}
        </GlassCard>

        {/* Predicted Risk Distribution */}
        <GlassCard className="np-analytics-card">
          <div className="np-panel-header">
            <div>
              <h3 className="np-panel-title">Model Estimate Distribution</h3>
              <p className="np-panel-subtitle">
                Stratified risk bands across your recorded Logistic Regression predictions
              </p>
            </div>
            <StatusBadge tone="neutral" size="sm">
              N = {analytics.totalProbs}
            </StatusBadge>
          </div>

          {loading ? (
            <SkeletonBlock height="180px" />
          ) : analytics.totalProbs === 0 ? (
            <EmptyState
              icon={Gauge}
              title="No Model Estimates Recorded"
              description="Run an assessment to visualize how model probability estimates stratify across risk bands."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div
                className="np-dist-bar"
                role="img"
                aria-label={`Model risk distribution across ${analytics.totalProbs} evaluations: ${analytics.lowBand} lower (<35%), ${analytics.modBand} moderate (35–49.9%), ${analytics.highBand} elevated (>=50%)`}
              >
                {analytics.lowBand > 0 && (
                  <div
                    style={{
                      width: `${(analytics.lowBand / analytics.totalProbs) * 100}%`,
                      background: 'var(--risk-low)',
                    }}
                    title={`Lower (<35%): ${analytics.lowBand}`}
                  />
                )}
                {analytics.modBand > 0 && (
                  <div
                    style={{
                      width: `${(analytics.modBand / analytics.totalProbs) * 100}%`,
                      background: 'var(--risk-moderate)',
                    }}
                    title={`Moderate (35–49.9%): ${analytics.modBand}`}
                  />
                )}
                {analytics.highBand > 0 && (
                  <div
                    style={{
                      width: `${(analytics.highBand / analytics.totalProbs) * 100}%`,
                      background: 'var(--risk-high)',
                    }}
                    title={`Elevated (>=50%): ${analytics.highBand}`}
                  />
                )}
              </div>

              <div className="np-dist-legend">
                <div className="np-dist-cell">
                  <div className="np-dist-cell-top">
                    <span className="np-status-dot" style={{ background: 'var(--risk-low)' }} />
                    <span>Lower (&lt; 35%)</span>
                  </div>
                  <div className="np-dist-cell-val np-tabular">{analytics.lowBand}</div>
                  <div className="np-dist-share np-tabular">
                    {Math.round((analytics.lowBand / analytics.totalProbs) * 100)}% of runs
                  </div>
                </div>
                <div className="np-dist-cell">
                  <div className="np-dist-cell-top">
                    <span className="np-status-dot" style={{ background: 'var(--risk-moderate)' }} />
                    <span>Moderate (35–49%)</span>
                  </div>
                  <div className="np-dist-cell-val np-tabular">{analytics.modBand}</div>
                  <div className="np-dist-share np-tabular">
                    {Math.round((analytics.modBand / analytics.totalProbs) * 100)}% of runs
                  </div>
                </div>
                <div className="np-dist-cell">
                  <div className="np-dist-cell-top">
                    <span className="np-status-dot" style={{ background: 'var(--risk-high)' }} />
                    <span>Elevated (&ge; 50%)</span>
                  </div>
                  <div className="np-dist-cell-val np-tabular">{analytics.highBand}</div>
                  <div className="np-dist-share np-tabular">
                    {Math.round((analytics.highBand / analytics.totalProbs) * 100)}% of runs
                  </div>
                </div>
              </div>

              <p className="np-dist-disclaimer">
                Reflects model probability stratification at t = 0.50 only — does not represent confirmed clinical outcomes.
              </p>
            </div>
          )}
        </GlassCard>
      </section>

      {/* 4. Six Structured Workflow Cards (Subgrid Aligned + Semantic Buttons) */}
      <section aria-label="Clinical Workflow Guide">
        <SectionHeader
          kicker="Standardized Protocol"
          title="Clinical Decision-Support Workflow"
          subtitle="Follow each stage from biomarker entry to patient-specific factor inspection and guidance."
        />

        <div className="np-workflow-grid">
          {WORKFLOW_STEPS.map((wf, idx) => (
            <WorkflowCard
              key={wf.step}
              step={wf.step}
              title={wf.title}
              description={wf.description}
              actionLabel={wf.actionLabel}
              icon={wf.icon}
              index={idx}
              onClick={() => onNavigate(wf.target)}
            />
          ))}
        </div>
      </section>

      {/* 5. Recent Records: Assessments & Predictions */}
      <section className="np-recent-split" aria-label="Recent Clinical Records">
        <GlassCard className="np-panel-card">
          <div className="np-panel-header">
            <div>
              <h3 className="np-panel-title">Recent Assessments</h3>
              <p className="np-panel-subtitle">Latest 5 patient profiles logged by your account</p>
            </div>
            <SecondaryButton size="sm" onClick={() => onNavigate('assessments')}>
              <span>View All</span>
              <ArrowRight size={14} aria-hidden="true" />
            </SecondaryButton>
          </div>

          {loading ? (
            <SkeletonBlock height="180px" />
          ) : recentAssessments.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="No Assessments Recorded Yet"
              description="Logged patient profiles appear here with evaluation status and run counts."
              actions={
                <PrimaryButton size="sm" onClick={() => onNavigate('prediction')}>
                  Create Assessment
                </PrimaryButton>
              }
            />
          ) : (
            <>
              <div className="np-desktop-table-wrap">
                <DataTableShell caption="Latest 5 patient biomarker assessments logged in your session">
                  <thead>
                    <tr>
                      <th>Assessment</th>
                      <th>Patient Ref</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAssessments.map((asm) => {
                      const rawId = String(asm.assessment_id || '')
                      const friendlyCode = lookupMaps.codeByAsmId.get(rawId) || rawId.slice(0, 12)
                      const hasRuns = Number(asm.prediction_count || 0) > 0
                      return (
                        <tr key={rawId || friendlyCode}>
                          <td>
                            <span className="np-code-chip np-tabular">{friendlyCode}</span>
                          </td>
                          <td>
                            {asm.patient_reference ? (
                              <strong style={{ color: 'var(--text-primary)' }}>{asm.patient_reference}</strong>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Unassigned</span>
                            )}
                          </td>
                          <td className="np-tabular" style={{ color: 'var(--text-secondary)' }}>
                            {formatTableDate(asm.created_at)}
                          </td>
                          <td>
                            <StatusBadge tone={hasRuns ? 'cyan' : 'neutral'} size="sm">
                              <span className="np-tabular">
                                {hasRuns ? `${asm.prediction_count} run` : 'Profile only'}
                              </span>
                            </StatusBadge>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <SecondaryButton size="sm" onClick={() => onNavigate('assessments')}>
                              Manage
                            </SecondaryButton>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </DataTableShell>
              </div>

              <div className="np-mobile-record-list" aria-label="Recent Assessments Mobile List">
                {recentAssessments.map((asm) => {
                  const rawId = String(asm.assessment_id || '')
                  const friendlyCode = lookupMaps.codeByAsmId.get(rawId) || rawId.slice(0, 12)
                  const hasRuns = Number(asm.prediction_count || 0) > 0
                  return (
                    <div key={`m-${rawId || friendlyCode}`} className="np-mobile-record-card">
                      <div className="np-mobile-record-top">
                        <span className="np-code-chip np-tabular">{friendlyCode}</span>
                        <StatusBadge tone={hasRuns ? 'cyan' : 'neutral'} size="sm">
                          <span className="np-tabular">
                            {hasRuns ? `${asm.prediction_count} run` : 'Profile only'}
                          </span>
                        </StatusBadge>
                      </div>
                      <div className="np-mobile-record-meta">
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {asm.patient_reference || 'Unassigned Patient Ref'}
                        </strong>
                        <span className="np-tabular">{formatTableDate(asm.created_at)}</span>
                      </div>
                      <div className="np-mobile-record-actions">
                        <SecondaryButton size="sm" onClick={() => onNavigate('assessments')}>
                          Manage Assessments
                        </SecondaryButton>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </GlassCard>

        <GlassCard className="np-panel-card">
          <div className="np-panel-header">
            <div>
              <h3 className="np-panel-title">Recent Predictions</h3>
              <p className="np-panel-subtitle">Latest 5 Logistic Regression risk evaluations</p>
            </div>
            <SecondaryButton size="sm" onClick={() => onNavigate('history')}>
              <span>View History</span>
              <ArrowRight size={14} aria-hidden="true" />
            </SecondaryButton>
          </div>

          {loading ? (
            <SkeletonBlock height="180px" />
          ) : recentPredictions.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No Predictions Generated Yet"
              description="Submit an 11-biomarker patient assessment to calculate individualized model probability."
              actions={
                <PrimaryButton size="sm" onClick={() => onNavigate('prediction')}>
                  Run First Prediction
                </PrimaryButton>
              }
            />
          ) : (
            <>
              <div className="np-desktop-table-wrap">
                <DataTableShell caption="Latest 5 Logistic Regression risk predictions">
                  <thead>
                    <tr>
                      <th>Patient / Record</th>
                      <th>Risk Band</th>
                      <th>Estimate</th>
                      <th style={{ textAlign: 'right' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPredictions.map((pred) => {
                      const rawPid = String(pred.prediction_id || '')
                      const rawAsmId = String(pred.assessment_id || '')
                      const meta = lookupMaps.predMetaById.get(rawPid)
                      const patientRef =
                        pred.patient_reference ||
                        pred.patient_reference_id ||
                        meta?.patientRef ||
                        lookupMaps.refByAsmId.get(rawAsmId) ||
                        null
                      const recordCode = meta?.predictionCode || rawPid.slice(0, 12) || '—'
                      const prob = Number(pred.predicted_probability || 0)
                      const isPositive = Number(pred.predicted_class) === 1
                      const badgeTone = isPositive ? 'high' : prob >= 0.35 ? 'moderate' : 'low'
                      const badgeText = isPositive ? 'Elevated (1)' : prob >= 0.35 ? 'Moderate (0)' : 'Lower (0)'
                      const probPct = (prob * 100).toFixed(1)

                      return (
                        <tr key={rawPid || recordCode}>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              {patientRef ? (
                                <strong style={{ color: 'var(--text-primary)' }}>{patientRef}</strong>
                              ) : (
                                <span className="np-code-chip np-tabular">{recordCode}</span>
                              )}
                              {patientRef && (
                                <span className="np-tabular" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                  {recordCode}
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <StatusBadge tone={badgeTone} dot size="sm">
                              {badgeText}
                            </StatusBadge>
                          </td>
                          <td
                            className="np-tabular"
                            style={{
                              fontWeight: 700,
                              color: isPositive
                                ? 'var(--risk-high-text)'
                                : prob >= 0.35
                                  ? 'var(--risk-moderate)'
                                  : 'var(--risk-low)',
                            }}
                          >
                            {probPct}%
                          </td>
                          <td className="np-tabular" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>
                            {formatTableDate(pred.created_at)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </DataTableShell>
              </div>

              <div className="np-mobile-record-list" aria-label="Recent Predictions Mobile List">
                {recentPredictions.map((pred) => {
                  const rawPid = String(pred.prediction_id || '')
                  const rawAsmId = String(pred.assessment_id || '')
                  const meta = lookupMaps.predMetaById.get(rawPid)
                  const patientRef =
                    pred.patient_reference ||
                    pred.patient_reference_id ||
                    meta?.patientRef ||
                    lookupMaps.refByAsmId.get(rawAsmId) ||
                    null
                  const recordCode = meta?.predictionCode || rawPid.slice(0, 12) || '—'
                  const prob = Number(pred.predicted_probability || 0)
                  const isPositive = Number(pred.predicted_class) === 1
                  const badgeTone = isPositive ? 'high' : prob >= 0.35 ? 'moderate' : 'low'
                  const badgeText = isPositive ? 'Elevated (1)' : prob >= 0.35 ? 'Moderate (0)' : 'Lower (0)'
                  const probPct = (prob * 100).toFixed(1)

                  return (
                    <div key={`m-${rawPid || recordCode}`} className="np-mobile-record-card">
                      <div className="np-mobile-record-top">
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {patientRef || recordCode}
                        </strong>
                        <StatusBadge tone={badgeTone} dot size="sm">
                          {badgeText}
                        </StatusBadge>
                      </div>
                      <div className="np-mobile-record-meta">
                        <span
                          className="np-tabular"
                          style={{
                            fontWeight: 700,
                            fontSize: '0.95rem',
                            color: isPositive
                              ? 'var(--risk-high-text)'
                              : prob >= 0.35
                                ? 'var(--risk-moderate)'
                                : 'var(--risk-low)',
                          }}
                        >
                          {probPct}% estimate
                        </span>
                        <span className="np-tabular">{formatTableDate(pred.created_at)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </GlassCard>
      </section>
    </div>
  )
}
