import React, { useState } from 'react'
import {
  Activity,
  Apple,
  Ban,
  Brain,
  Check,
  Download,
  FileText,
  Footprints,
  HeartHandshake,
  Info,
  Lightbulb,
  Moon,
  Stethoscope,
  X,
} from 'lucide-react'
import { generateCounsellingGuidePdf } from '../utils/generateCounsellingPdf.js'
import {
  GlassCard,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from '../components/ui/index.js'

const COUNSELLING_CATEGORIES = [
  {
    id: 'nutrition',
    code: 'A',
    title: 'Healthy Nutrition',
    tagline: 'Wholesome dietary foundations to nourish the myocardium and protect blood vessels',
    icon: Apple,
    counsellingPoints: [
      {
        id: 'nut_balanced',
        title: 'Embrace a Balanced, Varied Diet',
        explanation: 'Guide patients towards balanced plates composed of fresh produce, lean proteins, and complex carbohydrates. Balanced nutrition provides essential micronutrients and antioxidants that reduce systemic vascular inflammation.',
        counsellingTip: 'Suggest the "Half-Plate Rule": Fill half the meal with vegetables/greens, one quarter with lean protein, and one quarter with whole grains.',
      },
      {
        id: 'nut_produce',
        title: 'Prioritize Colorful Fruits and Vegetables',
        explanation: 'Encourage consumption of seasonal vegetables and fresh fruits naturally rich in dietary fiber and polyphenols supporting blood pressure regulation.',
        counsellingTip: 'Aim for 4 to 5 servings daily. Recommend fresh, steamed, or roasted preparation over deep-fried options.',
      },
      {
        id: 'nut_grains',
        title: 'Choose Whole Grains over Refined Carbohydrates',
        explanation: 'Whole oats, brown rice, barley, quinoa, and whole-wheat breads sustain steady blood glucose levels and supply soluble fibers.',
        counsellingTip: 'Advise checking nutrition labels so whole grain appears as the first ingredient.',
      },
      {
        id: 'nut_salt',
        title: 'Limit Excess Dietary Sodium (Salt)',
        explanation: 'Excessive sodium contributes to fluid retention, increasing vascular workload and congestive heart failure symptoms.',
        counsellingTip: 'Discuss sodium targets (< 2,000 mg/day when clinically advised) and seasoning meals with herbs, lemon, and garlic.',
      },
      {
        id: 'nut_fats',
        title: 'Limit Saturated and Trans Fats',
        explanation: 'Minimizing trans fats and heavily processed meats supports healthier lipid profiles and arterial protection.',
        counsellingTip: 'Encourage olive oil, nuts, seeds, and omega-3 rich fish as heart-conscious replacements.',
      },
      {
        id: 'nut_habits',
        title: 'Cultivate Mindful Eating Habits',
        explanation: 'Consistent meal intervals and unhurried eating prevent glycemic swings and overnight digestive strain.',
        counsellingTip: 'Encourage lighter evening meals at least 2 to 3 hours before bedtime.',
      },
    ],
  },
  {
    id: 'activity',
    code: 'B',
    title: 'Physical Activity',
    tagline: 'Gradual, physician-cleared movement to strengthen cardiovascular endurance',
    icon: Footprints,
    counsellingPoints: [
      {
        id: 'act_walking',
        title: 'Engage in Regular Daily Walking',
        explanation: 'Moderate walking supports myocardial conditioning, peripheral oxygen extraction, and venous return.',
        counsellingTip: 'Two short 10–15 minute walks daily can be easier to sustain than one single session.',
      },
      {
        id: 'act_appropriate',
        title: 'Choose Low-Impact Activities',
        explanation: 'Tailored low-impact movement protects joints while building cardiovascular stamina.',
        counsellingTip: 'Use the "Talk Test": patients should be able to hold a steady conversation without gasping.',
      },
      {
        id: 'act_inactivity',
        title: 'Break Up Prolonged Sedentary Time',
        explanation: 'Extended uninterrupted sitting impairs vascular function and peripheral circulation.',
        counsellingTip: 'Stand or gently stretch for 2–3 minutes every 45–60 minutes of seated rest.',
      },
      {
        id: 'act_gradual',
        title: 'Progress Duration Gradually',
        explanation: 'Incremental weekly increases avoid sudden cardiovascular overload or arrhythmias.',
        counsellingTip: 'Increase weekly duration smoothly by 3–5 minutes only when comfortable.',
      },
      {
        id: 'act_consult',
        title: 'Seek Clinical Guidance Before New Regimens',
        explanation: 'Treating clinicians define safe exertion boundaries before any new program begins.',
        counsellingTip: 'Instruct patients to stop immediately and contact care if chest discomfort, dizziness, or unusual shortness of breath occurs.',
      },
    ],
  },
  {
    id: 'wellbeing',
    code: 'C',
    title: 'Emotional & Mental Wellbeing',
    tagline: 'Supporting autonomic balance and emotional resilience',
    icon: Brain,
    counsellingPoints: [
      {
        id: 'wb_stress',
        title: 'Proactive Stress Management',
        explanation: 'Chronic emotional stress elevates sympathetic activation and vascular workload.',
        counsellingTip: 'Protect 15–20 quiet minutes daily for calming, restorative personal routines.',
      },
      {
        id: 'wb_relaxation',
        title: 'Practice Paced Breathing',
        explanation: 'Slow diaphragmatic breathing encourages parasympathetic recovery and calmer heart rate dynamics.',
        counsellingTip: 'Demonstrate slow nasal inhalation for 4 seconds followed by steady 6–8 second exhalation.',
      },
      {
        id: 'wb_social',
        title: 'Maintain Warm Social Connections',
        explanation: 'Strong family and community ties improve long-term treatment adherence and outlook.',
        counsellingTip: 'Encourage routine check-ins with trusted family members or community groups.',
      },
      {
        id: 'wb_support',
        title: 'Involve Care Partners Openly',
        explanation: 'Sharing concerns with loved ones lowers feelings of isolation while managing chronic care.',
        counsellingTip: 'Invite family caregivers to clinic follow-ups so instructions feel shared.',
      },
      {
        id: 'wb_professional',
        title: 'Seek Mental Health Support When Needed',
        explanation: 'Addressing anxiety or low mood directly improves cardiovascular quality of life and self-care.',
        counsellingTip: 'Normalize counselling services as an integral part of comprehensive heart care.',
      },
    ],
  },
  {
    id: 'sleep',
    code: 'D',
    title: 'Healthy Sleep',
    tagline: 'Restorative nocturnal rest for autonomic and hemodynamic recovery',
    icon: Moon,
    counsellingPoints: [
      {
        id: 'slp_schedule',
        title: 'Keep Consistent Sleep-Wake Times',
        explanation: 'Stable sleep schedules regulate circadian blood pressure dipping and neurohormonal tone.',
        counsellingTip: 'Target 7–8 hours nightly with consistent wake-up times within 30 minutes.',
      },
      {
        id: 'slp_habits',
        title: 'Build Calm Bedtime Hygiene',
        explanation: 'A cool, quiet bedroom without late caffeine or bright screens improves sleep architecture.',
        counsellingTip: 'Limit evening fluids/caffeine per physician advice and wind down 45 minutes prior.',
      },
      {
        id: 'slp_problems',
        title: 'Report Persistent Sleep Disturbances',
        explanation: 'Loud snoring, daytime fatigue, or waking short of breath can warrant evaluation for sleep apnea or fluid shifts.',
        counsellingTip: 'Advise logging nocturnal awakenings or extra-pillow needs to share at visits.',
      },
    ],
  },
  {
    id: 'lifestyle',
    code: 'E',
    title: 'Lifestyle Habits',
    tagline: 'Eliminating vascular toxins and reinforcing daily self-care consistency',
    icon: Ban,
    counsellingPoints: [
      {
        id: 'ls_cessation',
        title: 'Complete Tobacco Cessation',
        explanation: 'Tobacco exposure injures vascular endothelium and lowers myocardial oxygen delivery.',
        counsellingTip: 'Discuss structured cessation helplines and physician-supervised cessation support.',
      },
      {
        id: 'ls_tobacco',
        title: 'Avoid Secondhand Smoke & Smokeless Tobacco',
        explanation: 'Passive smoke and non-combustible tobacco products still provoke acute blood-pressure spikes.',
        counsellingTip: 'Encourage a strictly smoke-free household and vehicle.',
      },
      {
        id: 'ls_alcohol',
        title: 'Limit or Abstain from Alcohol',
        explanation: 'Alcohol intake can weaken heart muscle function and trigger arrhythmias.',
        counsellingTip: 'Follow individualized physician guidance regarding complete abstinence or strict limits.',
      },
      {
        id: 'ls_overall',
        title: 'Anchor Consistent Daily Routines',
        explanation: 'Predictable routines support hydration balance, rest, and stress control.',
        counsellingTip: 'Pair healthy habits with existing daily cues like morning meals.',
      },
      {
        id: 'ls_medical_advice',
        title: 'Maintain Medical Follow-Through',
        explanation: 'Continuity of prescribed care plans prevents avoidable decompensations.',
        counsellingTip: 'Never change prescription timing or dosage without consulting the treating clinician.',
      },
    ],
  },
  {
    id: 'monitoring',
    code: 'F',
    title: 'Monitoring & Prevention',
    tagline: 'Structured follow-ups and early recognition of symptom changes',
    icon: Stethoscope,
    counsellingPoints: [
      {
        id: 'mon_checkups',
        title: 'Attend Scheduled Cardiology Checkups',
        explanation: 'Routine evaluations detect subclinical biomarker trends before symptoms intensify.',
        counsellingTip: 'Bring an updated medication list and recent symptom log to every appointment.',
      },
      {
        id: 'mon_bp',
        title: 'Track Home Blood Pressure Safely',
        explanation: 'Seated home measurements supplement clinical snapshots and track afterload control.',
        counsellingTip: 'Rest quietly for 5 minutes with feet flat before recording morning and evening readings.',
      },
      {
        id: 'mon_labs',
        title: 'Keep Up With Prescribed Lab Panels',
        explanation: 'Periodic renal, electrolyte, and metabolic blood work informs safe therapy adjustments.',
        counsellingTip: 'Keep laboratory requisitions scheduled ahead of clinic reviews.',
      },
      {
        id: 'mon_meds',
        title: 'Support Medication Adherence',
        explanation: 'Reliable adherence sustains symptom relief and reduces readmission risk.',
        counsellingTip: 'Use pill organizers or daily reminders tied to established routines.',
      },
      {
        id: 'mon_symptoms',
        title: 'Report Early Congestion Signs Promptly',
        explanation: 'Sudden weight gain, ankle swelling, or worsening breathlessness benefit from timely clinical attention.',
        counsellingTip: 'Ensure patients know whom to contact when warning signs appear.',
      },
    ],
  },
]

export default function HeartHealthCounsellingPage({ onNavigate }) {
  const [activeCategory, setActiveCategory] = useState('nutrition')
  const [checkedPoints, setCheckedPoints] = useState({})
  const [pdfFilterMode, setPdfFilterMode] = useState('exclude_checked')
  const [notice, setNotice] = useState('')

  const toggleCheck = (id) => {
    setNotice('')
    setCheckedPoints((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const isPointIncludedInPdf = (pointId) =>
    pdfFilterMode === 'exclude_checked' ? !checkedPoints[pointId] : Boolean(checkedPoints[pointId])

  const totalPoints = COUNSELLING_CATEGORIES.reduce((sum, c) => sum + c.counsellingPoints.length, 0)
  const includedPointsCount = COUNSELLING_CATEGORIES.reduce(
    (sum, c) => sum + c.counsellingPoints.filter((pt) => isPointIncludedInPdf(pt.id)).length,
    0
  )
  const excludedPointsCount = totalPoints - includedPointsCount

  const activeData = COUNSELLING_CATEGORIES.find((c) => c.id === activeCategory) || COUNSELLING_CATEGORIES[0]
  const ActiveCatIcon = activeData.icon

  const handleDownloadPdf = () => {
    const filteredCategories = COUNSELLING_CATEGORIES.map((cat) => ({
      ...cat,
      counsellingPoints: cat.counsellingPoints.filter((pt) => isPointIncludedInPdf(pt.id)),
    })).filter((cat) => cat.counsellingPoints.length > 0)

    if (filteredCategories.length === 0) {
      setNotice(
        pdfFilterMode === 'exclude_checked'
          ? 'All topics are currently excluded. Uncheck at least one topic to export the PDF.'
          : 'No topics are currently selected. Check at least one topic to export the PDF.'
      )
      return
    }
    setNotice('')
    generateCounsellingGuidePdf(filteredCategories)
  }

  const handleIncludeAll = () => {
    if (pdfFilterMode === 'exclude_checked') {
      setCheckedPoints({})
    } else {
      const next = {}
      COUNSELLING_CATEGORIES.forEach((cat) => cat.counsellingPoints.forEach((pt) => { next[pt.id] = true }))
      setCheckedPoints(next)
    }
  }

  const setCategoryBatch = (includeFlag) => {
    setCheckedPoints((prev) => {
      const updated = { ...prev }
      activeData.counsellingPoints.forEach((pt) => {
        const shouldCheck = pdfFilterMode === 'exclude_checked' ? !includeFlag : includeFlag
        if (shouldCheck) updated[pt.id] = true
        else delete updated[pt.id]
      })
      return updated
    })
  }

  return (
    <div className="np-page-shell">
      <PageHeader
        badge={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <HeartHandshake size={12} aria-hidden="true" />
            <span>Preventive Cardiology &bull; Patient Education</span>
          </span>
        }
        badgeTone="cyan"
        badgeDot
        title="Heart Health Counselling & Education Guide"
        description="Structured lifestyle counselling topics organized across six clinical domains. Customize checklist selections below before downloading a patient handout PDF."
        actions={
          <>
            <SecondaryButton onClick={handleDownloadPdf}>
              <Download size={16} aria-hidden="true" />
              <span className="np-tabular">Download PDF ({includedPointsCount}/{totalPoints})</span>
            </SecondaryButton>
            <PrimaryButton onClick={() => onNavigate('prediction')}>
              <Activity size={16} aria-hidden="true" />
              <span>Assess New Patient</span>
            </PrimaryButton>
          </>
        }
      />

      {notice && (
        <div className="alert-banner warning" role="alert">
          <Info size={17} style={{ color: 'var(--risk-moderate)', flexShrink: 0 }} />
          <span>{notice}</span>
        </div>
      )}

      {/* PDF Export Customization Card */}
      <GlassCard style={{ padding: '1.15rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <FileText size={18} style={{ color: 'var(--accent-cyan)' }} aria-hidden="true" />
            <div>
              <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>PDF Export Customization</strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '8px' }}>
                Selecting categories only switches tabs; click Download PDF to generate your handout.
              </span>
            </div>
          </div>

          <div className="np-tabs-segment" role="group" aria-label="PDF checkbox mode">
            <button
              type="button"
              className={`np-tab-btn ${pdfFilterMode === 'exclude_checked' ? 'is-active' : ''}`}
              onClick={() => setPdfFilterMode('exclude_checked')}
            >
              Check to Remove (Default)
            </button>
            <button
              type="button"
              className={`np-tab-btn ${pdfFilterMode === 'include_checked' ? 'is-active' : ''}`}
              onClick={() => setPdfFilterMode('include_checked')}
            >
              Check to Include
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <StatusBadge tone="low" size="sm">
              <Check size={12} aria-hidden="true" />
              <span className="np-tabular">{includedPointsCount} Included in PDF</span>
            </StatusBadge>
            <StatusBadge tone={excludedPointsCount > 0 ? 'high' : 'neutral'} size="sm">
              <X size={12} aria-hidden="true" />
              <span className="np-tabular">{excludedPointsCount} Excluded</span>
            </StatusBadge>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <SecondaryButton size="sm" onClick={handleIncludeAll}>Reset (Include All)</SecondaryButton>
            <SecondaryButton size="sm" onClick={() => setCategoryBatch(false)}>
              Exclude Domain {activeData.code}
            </SecondaryButton>
            <SecondaryButton size="sm" onClick={() => setCategoryBatch(true)}>
              Include Domain {activeData.code}
            </SecondaryButton>
          </div>
        </div>
      </GlassCard>

      {/* Six Domain Selector Tabs */}
      <div className="np-counselling-cats" role="tablist" aria-label="Counselling domains">
        {COUNSELLING_CATEGORIES.map((cat) => {
          const isActive = cat.id === activeCategory
          const CatIcon = cat.icon
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveCategory(cat.id)}
              className="np-surface np-surface-glass"
              style={{
                padding: '0.9rem 1.05rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.8rem',
                textAlign: 'left',
                cursor: 'pointer',
                borderColor: isActive ? 'var(--border-glow)' : 'var(--border-subtle)',
                background: isActive ? 'var(--accent-cyan-soft)' : 'var(--surface-glass)',
              }}
            >
              <span
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: isActive ? 'var(--bg-secondary)' : 'var(--surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                  color: isActive ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <CatIcon size={18} strokeWidth={1.9} />
              </span>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: isActive ? 'var(--accent-cyan)' : 'var(--text-muted)' }}>
                  Domain {cat.code}
                </span>
                <span style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {cat.title}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {/* Active Domain Points */}
      <GlassCard style={{ padding: '1.6rem 1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingBottom: '1.25rem', marginBottom: '1.35rem', borderBottom: '1px solid var(--border-subtle)' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: 'var(--accent-cyan-soft)',
              border: '1px solid var(--border-glow)',
              color: 'var(--accent-cyan)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
            aria-hidden="true"
          >
            <ActiveCatIcon size={22} strokeWidth={1.9} />
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent-cyan)' }}>
              Domain {activeData.code} &bull; Practice Checklist
            </div>
            <h2 style={{ margin: '2px 0 4px', fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {activeData.title}
            </h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              {activeData.tagline}
            </p>
          </div>
        </div>

        <div className="np-counselling-grid">
          {activeData.counsellingPoints.map((point) => {
            const isIncluded = isPointIncludedInPdf(point.id)
            const isExcluded = !isIncluded
            const isChecked = Boolean(checkedPoints[point.id])

            return (
              <div
                key={point.id}
                onClick={() => toggleCheck(point.id)}
                style={{
                  border: `1px ${isExcluded ? 'dashed var(--risk-high-border)' : 'solid var(--border-subtle)'}`,
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.25rem',
                  background: isExcluded ? 'var(--risk-high-bg)' : 'var(--surface-subtle)',
                  opacity: isExcluded ? 0.72 : 1,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.9rem',
                  transition: 'opacity 150ms ease, border-color 150ms ease',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.6rem' }}>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', cursor: 'pointer', flex: 1 }}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleCheck(point.id)}
                        style={{ marginTop: '3px', width: '17px', height: '17px', accentColor: 'var(--accent-cyan)', cursor: 'pointer' }}
                      />
                      <span style={{ fontSize: '0.96rem', fontWeight: 600, color: 'var(--text-primary)', textDecoration: isExcluded ? 'line-through' : 'none' }}>
                        {point.title}
                      </span>
                    </label>

                    <StatusBadge tone={isExcluded ? 'high' : 'low'} size="sm">
                      {isExcluded ? 'Excluded' : 'Included'}
                    </StatusBadge>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {point.explanation}
                  </p>
                </div>

                <div
                  style={{
                    background: 'var(--bg-secondary)',
                    borderLeft: '3px solid var(--accent-cyan)',
                    borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                    padding: '0.65rem 0.85rem',
                    fontSize: '0.8rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.48,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.71rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent-cyan)', marginBottom: '2px' }}>
                    <Lightbulb size={12} aria-hidden="true" />
                    <span>Clinical Conversation Tip</span>
                  </div>
                  {point.counsellingTip}
                </div>
              </div>
            )
          })}
        </div>
      </GlassCard>
    </div>
  )
}
