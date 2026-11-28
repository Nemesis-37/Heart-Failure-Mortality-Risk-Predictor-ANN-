import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Activity,
  ArrowRight,
  BookOpen,
  ClipboardList,
  Clock,
  CornerDownLeft,
  HeartHandshake,
  LayoutDashboard,
  Search,
  UserCheck,
  X,
  type LucideIcon,
} from 'lucide-react'
import { BIOMARKER_CONFIG } from '../../utils/biomarkerMetadata.js'
import { fetchBackendAssessments, getAssessments } from '../../services/assessmentStore.js'
import { prefetchRoute } from '../../utils/prefetch.js'
import type { AssessmentRecord, DoctorUser } from '../../types/clinical.ts'

export interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onNavigate: (pageId: string) => void
  doctorUser?: DoctorUser | null
}

interface PaletteItem {
  id: string
  label: string
  subtitle: string
  page: string
  icon: LucideIcon
  group: string
}

const NAV_COMMANDS: Array<{ id: string; label: string; subtitle: string; page: string; icon: LucideIcon }> = [
  { id: 'nav-dashboard', label: 'Doctor Dashboard', subtitle: 'KPI telemetry, activity chart & workflow', page: 'dashboard', icon: LayoutDashboard },
  { id: 'nav-prediction', label: 'New Prediction', subtitle: 'Patient Risk Assessment (11 biomarkers)', page: 'prediction', icon: Activity },
  { id: 'nav-assessments', label: 'Patient Assessments', subtitle: 'Search & manage stored patient profiles', page: 'assessments', icon: ClipboardList },
  { id: 'nav-history', label: 'Prediction History', subtitle: 'Audit log of recorded model runs', page: 'history', icon: Clock },
  { id: 'nav-parameters', label: 'Biomarker Guide', subtitle: 'Cohort ranges & definitions (11 Biomarkers)', page: 'parameters', icon: BookOpen },
  { id: 'nav-counselling', label: 'Heart Health Counselling', subtitle: 'Six-domain preventive lifestyle guidance', page: 'counselling', icon: HeartHandshake },
]

/**
 * CommandPalette
 * ==============
 * Accessible Cmd+K / Ctrl+K quick launcher across navigation destinations,
 * the 11 clinical biomarkers, and strictly the signed-in doctor's patient IDs.
 */
export default function CommandPalette({
  open,
  onClose,
  onNavigate,
  doctorUser,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [remoteAssessments, setRemoteAssessments] = useState<AssessmentRecord[] | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)

  const doctorEmail = (doctorUser?.email || '').toLowerCase().trim()
  const doctorId = doctorUser?.doctorId || doctorUser?.doctor_id || null

  const closeAndReset = useCallback(() => {
    setQuery('')
    setSelectedIndex(0)
    onClose()
  }, [onClose])

  const localAssessments = useMemo(() => {
    if (!open || (!doctorEmail && !doctorId)) return []
    const records = getAssessments() as AssessmentRecord[]
    return (Array.isArray(records) ? records : []).filter((r) => {
      const rDocId = (r.doctorId || r.doctor_id || '').toString().toLowerCase().trim()
      return (
        Boolean(doctorEmail && rDocId === doctorEmail) ||
        Boolean(doctorId && rDocId === String(doctorId).toLowerCase())
      )
    })
  }, [open, doctorEmail, doctorId])

  useEffect(() => {
    if (!open || typeof document === 'undefined') return
    prevFocusRef.current = document.activeElement as HTMLElement | null

    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 25)

    let cancelled = false
    const token =
      typeof localStorage !== 'undefined' ? localStorage.getItem('cardiopredict_access_token') : null
    if (token) {
      fetchBackendAssessments()
        .then((remote) => {
          if (!cancelled && Array.isArray(remote)) {
            setRemoteAssessments(remote as AssessmentRecord[])
          }
        })
        .catch(() => {})
    }

    return () => {
      cancelled = true
      clearTimeout(timer)
      if (prevFocusRef.current && typeof prevFocusRef.current.focus === 'function') {
        prevFocusRef.current.focus()
      }
    }
  }, [open, doctorEmail, doctorId])

  const doctorAssessments = remoteAssessments ?? localAssessments

  const allItems = useMemo<PaletteItem[]>(() => {
    const q = query.toLowerCase().trim()

    const navMatches: PaletteItem[] = NAV_COMMANDS.filter(
      (n) => !q || n.label.toLowerCase().includes(q) || n.subtitle.toLowerCase().includes(q)
    ).map((n) => ({ ...n, group: 'Navigation' }))

    const biomarkerMatches: PaletteItem[] = BIOMARKER_CONFIG.filter(
      (b) =>
        !q ||
        b.label.toLowerCase().includes(q) ||
        b.key.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    ).map((b) => ({
      id: `bio-${b.key}`,
      label: b.label,
      subtitle: `${b.unit} • ${b.cohortSummary}`,
      page: 'parameters',
      icon: BookOpen,
      group: 'Biomarker Definitions',
    }))

    const seenRefs = new Set<string>()
    const patientMatches: PaletteItem[] = []
    for (const rec of doctorAssessments) {
      const refId = rec.patientReferenceId || rec.assessmentCode
      if (!refId || seenRefs.has(refId)) continue
      seenRefs.add(refId)
      const haystack = `${rec.patientReferenceId || ''} ${rec.assessmentCode || ''}`.toLowerCase()
      if (!q || haystack.includes(q)) {
        patientMatches.push({
          id: `pt-${rec.id || refId}`,
          label: rec.patientReferenceId || rec.assessmentCode || refId,
          subtitle: `Assessment ${rec.assessmentCode || 'Record'}${rec.predictedProbability !== null && rec.predictedProbability !== undefined ? ` • ${(Number(rec.predictedProbability) * 100).toFixed(1)}% est.` : ''}`,
          page: 'assessments',
          icon: UserCheck,
          group: 'Your Patient Records',
        })
      }
      if (patientMatches.length >= 6) break
    }

    return [...navMatches, ...patientMatches, ...(q ? biomarkerMatches : biomarkerMatches.slice(0, 4))]
  }, [query, doctorAssessments])

  const activeIndex = selectedIndex < allItems.length ? selectedIndex : 0

  const executeItem = (item?: PaletteItem) => {
    if (!item) return
    closeAndReset()
    onNavigate(item.page)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      closeAndReset()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (allItems.length > 0 ? (prev + 1) % allItems.length : 0))
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) =>
        allItems.length > 0 ? (prev - 1 + allItems.length) % allItems.length : 0
      )
      return
    }
    if (e.key === 'Enter' && allItems[activeIndex]) {
      e.preventDefault()
      executeItem(allItems[activeIndex])
      return
    }
    if (e.key === 'Tab' && dialogRef.current) {
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'input, button, [tabindex]:not([tabindex="-1"])'
        )
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
  }

  let lastGroup: string | null = null

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="np-cmd-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={closeAndReset}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Global Command Palette"
            className="np-cmd-dialog"
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -6 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.24 }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
          >
            <div className="np-cmd-search-row">
              <Search size={17} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                className="np-cmd-input"
                placeholder="Search pages, patient IDs (e.g. PT-2026), or biomarkers…"
                aria-label="Search portal commands, patient records, and biomarkers"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSelectedIndex(0)
                }}
              />
              <button
                type="button"
                className="np-icon-btn np-cmd-close-btn"
                onClick={closeAndReset}
                aria-label="Close quick search"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            <div className="np-cmd-results" role="listbox" aria-label="Command palette results">
              {allItems.length === 0 ? (
                <div style={{ padding: '2rem 1rem', textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  No matching views, authorized patient IDs, or biomarker entries found.
                </div>
              ) : (
                allItems.map((item, idx) => {
                  const IconComp = item.icon
                  const showGroup = item.group !== lastGroup
                  lastGroup = item.group
                  const isSelected = idx === activeIndex

                  return (
                    <React.Fragment key={item.id}>
                      {showGroup && <div className="np-cmd-group-title">{item.group}</div>}
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`np-cmd-item ${isSelected ? 'is-selected' : ''}`}
                        onMouseEnter={() => {
                          setSelectedIndex(idx)
                          prefetchRoute(item.page)
                        }}
                        onClick={() => executeItem(item)}
                      >
                        <div className="np-cmd-item-left">
                          <span className="np-cmd-item-icon" aria-hidden="true">
                            <IconComp size={15} strokeWidth={2} />
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="np-cmd-item-title">{item.label}</div>
                            <div className="np-cmd-item-sub np-tabular">{item.subtitle}</div>
                          </div>
                        </div>
                        <ArrowRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} aria-hidden="true" />
                      </button>
                    </React.Fragment>
                  )
                })
              )}
            </div>

            <div className="np-cmd-footer">
              <span>
                Navigate: ↑↓ &bull; Select: <CornerDownLeft size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> Enter &bull; Close: Esc
              </span>
              <span>Authorized clinical session scope only</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
