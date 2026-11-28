import React, { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Activity, ArrowRight, BookOpen, ChevronDown, Search, X } from 'lucide-react'
import {
  EmptyState,
  GlassCard,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from '../components/ui/index.js'

const PARAMETERS_DATA = [
  {
    id: 'ef',
    fieldName: 'ejection_fraction',
    name: 'Ejection Fraction (EF)',
    category: 'Quantitative',
    system: 'Hemodynamics',
    unit: '%',
    datasetRange: '14% – 80% (Mean: ~38.1%)',
    medicalNormal: '50% – 70%',
    importance: 'High',
    shortSummary:
      'Percentage of blood pumped out of the left ventricle with each contraction. Primary metric of systolic pump performance.',
    whatItRepresents:
      'The volumetric fraction of blood evacuated from the left ventricle with each contraction (Stroke Volume / End-Diastolic Volume).',
    meaningInDataset:
      'In the UCI cohort of 299 heart failure patients, ejection fraction ranged between 14% and 80%, with a mean of 38.1%.',
    whyIncludedInModel:
      'Differentiates reduced vs preserved systolic reserve and directly reflects cardiac output capacity.',
    datasetEncoding:
      'Continuous numerical percentage standardized via z-score scaling (StandardScaler) in the Logistic Regression pipeline.',
    referenceNote:
      'Clinically measured via echocardiography or cardiac MRI. Values <40% typically characterize HFrEF.',
  },
  {
    id: 'creatinine',
    fieldName: 'serum_creatinine',
    name: 'Serum Creatinine',
    category: 'Quantitative',
    system: 'Renal & Electrolytes',
    unit: 'mg/dL',
    datasetRange: '0.5 – 9.4 mg/dL (Mean: ~1.39)',
    medicalNormal: '0.7 – 1.3 mg/dL',
    importance: 'High',
    shortSummary:
      'Muscle metabolism byproduct filtered by renal glomeruli; key clinical indicator of cardiorenal filtration status.',
    whatItRepresents:
      'Circulating serum creatinine concentration, which inversely tracks estimated glomerular filtration rate (eGFR).',
    meaningInDataset:
      'Cohort creatinine values spanned 0.5 to 9.4 mg/dL with a median near 1.1 mg/dL.',
    whyIncludedInModel:
      'Captures cardiorenal interactions where impaired cardiac perfusion stresses kidney filtration capacity.',
    datasetEncoding:
      'Continuous float in mg/dL, z-score standardized inside the production scikit-learn pipeline.',
    referenceNote:
      'Interpreted alongside baseline muscle mass, hydration status, and comprehensive renal panels.',
  },
  {
    id: 'age',
    fieldName: 'age',
    name: 'Patient Age',
    category: 'Quantitative',
    system: 'Demographics',
    unit: 'years',
    datasetRange: '40 – 95 years (Mean: ~60.8)',
    medicalNormal: 'Adult baseline (contextual)',
    importance: 'Moderate',
    shortSummary:
      'Chronological age at assessment time. Non-modifiable demographic context reflecting baseline physiological reserve.',
    whatItRepresents:
      'Recorded patient age in years at clinical admission or assessment baseline.',
    meaningInDataset:
      'Cohort participants ranged from 40 to 95 years (mean ~60.8 years).',
    whyIncludedInModel:
      'Standard epidemiological covariate adjusting statistical baseline probabilities across age strata.',
    datasetEncoding:
      'Continuous numerical age in years, standardized prior to linear log-odds scoring.',
    referenceNote:
      'Non-modifiable contextual variable used for overall patient stratification alongside clinical exam.',
  },
  {
    id: 'sodium',
    fieldName: 'serum_sodium',
    name: 'Serum Sodium',
    category: 'Quantitative',
    system: 'Renal & Electrolytes',
    unit: 'mEq/L',
    datasetRange: '113 – 148 mEq/L (Mean: ~136.6)',
    medicalNormal: '135 – 145 mEq/L',
    importance: 'Moderate',
    shortSummary:
      'Primary extracellular electrolyte regulating plasma osmolality and neurohormonal fluid balance.',
    whatItRepresents:
      'Plasma concentration of sodium cations (Na+) in mEq/L.',
    meaningInDataset:
      'Values spanned 113 to 148 mEq/L; lower serum sodium carries a negative cohort coefficient (shifts risk upward when low).',
    whyIncludedInModel:
      'Reflects neurohormonal activation and fluid handling dynamics in heart failure physiology.',
    datasetEncoding:
      'Continuous float in mEq/L normalized via StandardScaler.',
    referenceNote:
      'Serum sodium <135 mEq/L defines clinical hyponatremia and is evaluated with complete electrolyte labs.',
  },
  {
    id: 'cpk',
    fieldName: 'creatinine_phosphokinase',
    name: 'Creatinine Phosphokinase (CPK)',
    category: 'Quantitative',
    system: 'Hematology & Enzymes',
    unit: 'mcg/L',
    datasetRange: '23 – 7,861 mcg/L (Median: ~250)',
    medicalNormal: '10 – 120 mcg/L',
    importance: 'Moderate',
    shortSummary:
      'Intracellular muscle and cardiac enzyme elevated during active cellular turnover or strain.',
    whatItRepresents:
      'Serum catalytic concentration of creatine kinase enzyme in blood.',
    meaningInDataset:
      'Cohort distribution showed positive skewness ranging from 23 to 7,861 mcg/L.',
    whyIncludedInModel:
      'Provides biochemical enzymatic context regarding acute tissue strain or ischemic injury.',
    datasetEncoding:
      'Continuous value in mcg/L standardized in the feature preprocessing stage.',
    referenceNote:
      'Interpreted clinically alongside clinical symptoms and cardiac biomarkers.',
  },
  {
    id: 'platelets',
    fieldName: 'platelets',
    name: 'Platelet Count',
    category: 'Quantitative',
    system: 'Hematology & Enzymes',
    unit: 'cells/µL',
    datasetRange: '25,100 – 850,000 (Mean: ~263,358)',
    medicalNormal: '150,000 – 450,000 cells/µL',
    importance: 'Low-Moderate',
    shortSummary:
      'Circulating thrombocyte count essential for primary hemostasis and inflammatory homeostasis.',
    whatItRepresents:
      'Absolute blood platelet concentration per microliter.',
    meaningInDataset:
      'Spanned 25,100 to 850,000 cells/µL centered near 263,358.',
    whyIncludedInModel:
      'Captures systemic hematological and congestive congestion signatures in tabular cohort modeling.',
    datasetEncoding:
      'Continuous absolute count scaled via z-score standardization.',
    referenceNote:
      'Assessed within complete blood count (CBC) trends.',
  },
  {
    id: 'anaemia',
    fieldName: 'anaemia',
    name: 'Anaemia',
    category: 'Binary & Demographic',
    system: 'Hematology & Enzymes',
    unit: 'Binary (0 / 1)',
    datasetRange: '0 (57% absent) or 1 (43% present)',
    medicalNormal: '0 (Hb >= 12 g/dL)',
    importance: 'Moderate',
    shortSummary:
      'Reduced circulating red blood cells or hemoglobin (<12 g/dL), increasing oxygen delivery demand.',
    whatItRepresents:
      'Documented clinical indicator of decreased hemoglobin oxygen-carrying capacity.',
    meaningInDataset:
      '43% of UCI patients presented with documented anaemia.',
    whyIncludedInModel:
      'Captures cardiorenal-anaemia workload amplification.',
    datasetEncoding:
      '0 = Absent, 1 = Present (standardized prior to model dot product).',
    referenceNote:
      'Evaluated with serial CBC and iron studies.',
  },
  {
    id: 'diabetes',
    fieldName: 'diabetes',
    name: 'Diabetes Mellitus',
    category: 'Binary & Demographic',
    system: 'Metabolic & Lifestyle',
    unit: 'Binary (0 / 1)',
    datasetRange: '0 (58% no) or 1 (42% yes)',
    medicalNormal: '0 (No diagnosis)',
    importance: 'Moderate',
    shortSummary:
      'Documented metabolic disorder of chronic glycemic dysregulation.',
    whatItRepresents:
      'Binary clinical diagnosis flag for diabetes mellitus.',
    meaningInDataset:
      '42% of the 299 cohort patients had documented diabetes.',
    whyIncludedInModel:
      'Represents microvascular and metabolic comorbidity burden in chronic heart failure.',
    datasetEncoding:
      '0 = No diagnosis, 1 = Confirmed diagnosis.',
    referenceNote:
      'Assessed alongside HbA1c and longitudinal metabolic care.',
  },
  {
    id: 'hbp',
    fieldName: 'high_blood_pressure',
    name: 'High Blood Pressure',
    category: 'Binary & Demographic',
    system: 'Hemodynamics',
    unit: 'Binary (0 / 1)',
    datasetRange: '0 (65% no) or 1 (35% yes)',
    medicalNormal: '0 (Normotensive)',
    importance: 'Moderate',
    shortSummary:
      'Documented arterial hypertension history driving chronic ventricular afterload.',
    whatItRepresents:
      'Binary baseline history of systemic hypertension.',
    meaningInDataset:
      '35% of cohort records had documented hypertension.',
    whyIncludedInModel:
      'Accounts for chronic systemic afterload and myocardial hypertrophy predisposition.',
    datasetEncoding:
      '0 = Normotensive, 1 = Hypertension history.',
    referenceNote:
      'Reviewed alongside home and ambulatory blood-pressure logs.',
  },
  {
    id: 'sex',
    fieldName: 'sex',
    name: 'Biological Sex',
    category: 'Binary & Demographic',
    system: 'Demographics',
    unit: '0: Female, 1: Male',
    datasetRange: '0 (35% Female) or 1 (65% Male)',
    medicalNormal: 'Non-modifiable demographic',
    importance: 'Low-Moderate',
    shortSummary:
      'Biological sex recorded at baseline. Non-modifiable epidemiological covariate.',
    whatItRepresents:
      'Binary demographic category encoded per UCI dataset convention.',
    meaningInDataset:
      '65% male (1) and 35% female (0) across 299 records.',
    whyIncludedInModel:
      'Adjusts for sex-related cohort distribution differences in linear modeling.',
    datasetEncoding:
      '0 = Female, 1 = Male (categorical key, not ordinal).',
    referenceNote:
      'Non-modifiable demographic context; never an actionable treatment target.',
  },
  {
    id: 'smoking',
    fieldName: 'smoking',
    name: 'Smoking History',
    category: 'Binary & Demographic',
    system: 'Metabolic & Lifestyle',
    unit: 'Binary (0 / 1)',
    datasetRange: '0 (68% non-smoker) or 1 (32% smoker)',
    medicalNormal: '0 (Non-smoker)',
    importance: 'Moderate',
    shortSummary:
      'Active tobacco smoking indicator affecting endothelial function and oxygen extraction.',
    whatItRepresents:
      'Documented active tobacco consumption at cohort admission.',
    meaningInDataset:
      '32% of UCI cohort participants were recorded as active smokers.',
    whyIncludedInModel:
      'Encodes lifestyle vascular exposure in the 11-feature covariate vector.',
    datasetEncoding:
      '0 = Non-smoker, 1 = Smoker (binary indicator).',
    referenceNote:
      'Smoking cessation support is routinely reviewed during consultations.',
  },
]

const SYSTEMS = ['ALL', 'Hemodynamics', 'Renal & Electrolytes', 'Hematology & Enzymes', 'Metabolic & Lifestyle', 'Demographics']

export default function ClinicalGuidePage({ onNavigate }) {
  const [activeCategory, setActiveCategory] = useState('ALL')
  const [activeSystem, setActiveSystem] = useState('ALL')
  const [searchTerm, setSearchTerm] = useState('')
  const [expandedCardId, setExpandedCardId] = useState(null)

  const filteredParameters = PARAMETERS_DATA.filter((p) => {
    const matchesCategory =
      activeCategory === 'ALL' ||
      (activeCategory === 'QUANT' && p.category === 'Quantitative') ||
      (activeCategory === 'BINARY' && p.category === 'Binary & Demographic')

    const matchesSystem = activeSystem === 'ALL' || p.system === activeSystem
    const q = searchTerm.toLowerCase().trim()
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.fieldName.toLowerCase().includes(q) ||
      p.shortSummary.toLowerCase().includes(q) ||
      p.system.toLowerCase().includes(q)

    return matchesCategory && matchesSystem && matchesSearch
  })

  return (
    <div className="np-page-shell">
      <PageHeader
        badge={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <BookOpen size={12} aria-hidden="true" />
            <span>UCI Heart Failure Reference &bull; 11 Production Features</span>
          </span>
        }
        badgeTone="cyan"
        badgeDot
        title="Biomarker Guide"
        description="Reference manual for all 11 baseline patient biomarkers evaluated by the production Logistic Regression risk model. Note: post-baseline follow-up time is excluded to prevent target leakage."
        meta={
          <span>
            <strong>Source Cohort:</strong> Ahmad et al. (2017) / Chicco &amp; Jurman (BMC Medical Informatics, 2020) &bull; N = 299 patients
          </span>
        }
        actions={
          <PrimaryButton onClick={() => onNavigate('prediction')}>
            <Activity size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Launch Prediction Form</span>
          </PrimaryButton>
        }
      />

      {/* Search & Category Controls */}
      <GlassCard className="np-controls-bar">
        <div className="np-search-wrap">
          <Search size={16} className="np-search-icon" aria-hidden="true" />
          <input
            type="text"
            className="np-search-input"
            placeholder="Search parameter, physiological system, or field key (e.g. serum_creatinine)…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button type="button" className="np-clear-search" onClick={() => setSearchTerm('')} aria-label="Clear search">
              <X size={15} />
            </button>
          )}
        </div>

        <div className="np-tabs-segment" role="group" aria-label="Feature category filter">
          {[
            { id: 'ALL', label: 'All (11)' },
            { id: 'QUANT', label: 'Quantitative (6)' },
            { id: 'BINARY', label: 'Binary & Demo (5)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`np-tab-btn ${activeCategory === tab.id ? 'is-active' : ''}`}
              onClick={() => setActiveCategory(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <SecondaryButton size="sm" onClick={() => setExpandedCardId('ALL')}>
            Expand All
          </SecondaryButton>
          <SecondaryButton size="sm" onClick={() => setExpandedCardId(null)}>
            Collapse All
          </SecondaryButton>
        </div>
      </GlassCard>

      {/* Physiological System Chips */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>System:</span>
        {SYSTEMS.map((sys) => (
          <button
            key={sys}
            type="button"
            className={`np-tab-btn ${activeSystem === sys ? 'is-active' : ''}`}
            style={{
              border: '1px solid var(--border-subtle)',
              background: activeSystem === sys ? 'var(--accent-cyan-soft)' : 'var(--surface-glass)',
            }}
            onClick={() => setActiveSystem(sys)}
          >
            {sys}
          </button>
        ))}
      </div>

      {/* Parameters Cards */}
      {filteredParameters.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No clinical parameters match your filter"
          description="Try searching a different clinical term or reset category and system filters."
          actions={
            <SecondaryButton
              onClick={() => {
                setSearchTerm('')
                setActiveCategory('ALL')
                setActiveSystem('ALL')
              }}
            >
              Reset Filters
            </SecondaryButton>
          }
        />
      ) : (
        <div className="np-guide-grid">
          {filteredParameters.map((param) => {
            const isExpanded = expandedCardId === 'ALL' || expandedCardId === param.id
            return (
              <GlassCard key={param.id} style={{ padding: '1.35rem 1.45rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                      <StatusBadge tone={param.category === 'Quantitative' ? 'blue' : 'violet'} size="sm">
                        {param.category}
                      </StatusBadge>
                      <StatusBadge tone="neutral" size="sm">{param.system}</StatusBadge>
                      <code className="np-code-chip" style={{ fontSize: '0.7rem' }}>{param.fieldName}</code>
                    </div>
                    <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {param.name}
                    </h3>
                  </div>

                  <StatusBadge
                    tone={param.importance === 'High' ? 'cyan' : 'neutral'}
                    size="sm"
                  >
                    {param.importance} Weight
                  </StatusBadge>
                </div>

                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {param.shortSummary}
                </p>

                <div className="pr-inputs-summary-grid" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                  <div className="pr-summary-cell">
                    <span className="pr-summary-label">Unit</span>
                    <span className="pr-summary-val np-tabular" style={{ fontSize: '0.8rem' }}>{param.unit}</span>
                  </div>
                  <div className="pr-summary-cell">
                    <span className="pr-summary-label">Cohort Range</span>
                    <span className="pr-summary-val np-tabular" style={{ fontSize: '0.8rem' }}>{param.datasetRange}</span>
                  </div>
                  <div className="pr-summary-cell">
                    <span className="pr-summary-label">Reference</span>
                    <span className="pr-summary-val np-tabular" style={{ fontSize: '0.8rem', color: 'var(--risk-low)' }}>{param.medicalNormal}</span>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
                    >
                      <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                        <div>
                          <div style={{ fontSize: '0.73rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent-cyan)' }}>Physiological Meaning</div>
                          <p style={{ margin: '2px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{param.whatItRepresents}</p>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.73rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent-cyan)' }}>UCI Cohort Findings</div>
                          <p style={{ margin: '2px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{param.meaningInDataset}</p>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.73rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent-cyan)' }}>Encoding &amp; Reference</div>
                          <p style={{ margin: '2px 0 0', fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{param.datasetEncoding} {param.referenceNote}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <SecondaryButton size="sm" onClick={() => setExpandedCardId((prev) => (prev === param.id ? null : param.id))}>
                    <span>{isExpanded ? 'Hide Details' : 'View Reference'}</span>
                    <ChevronDown
                      size={14}
                      style={{
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 180ms ease',
                      }}
                    />
                  </SecondaryButton>

                  <button
                    type="button"
                    className="np-code-link"
                    style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    onClick={() => onNavigate('prediction')}
                  >
                    <span>Evaluate in Model</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}
    </div>
  )
}
