/**
 * biomarkerMetadata.js
 * ====================
 * Reviewed clinical biomarker metadata, existing validation bounds, and
 * informational reference-range evaluation matching ClinicalGuidePage.jsx
 * and models/lr_explainer.py.
 *
 * Governance:
 * - Reference ranges shown are informational reference anchors only and are
 *   distinct from the fitted Logistic Regression model output.
 * - Valid out-of-range inputs are NEVER blocked from submission.
 * - Demographic attributes (age, sex) are non-modifiable contextual variables
 *   and never labeled as diseased/abnormal.
 */

export const BIOMARKER_CONFIG = [
  {
    key: 'age',
    label: 'Age',
    unit: 'years',
    category: 'Demographics',
    type: 'continuous',
    validationMin: 1,
    validationMax: 120,
    cohortSummary: 'Cohort 40–95 yrs (Mean ~60.8)',
    referenceLabel: 'Contextual demographic (1–120 yrs)',
    hasReferenceBand: false,
  },
  {
    key: 'sex',
    label: 'Biological Sex',
    unit: 'Female (0) / Male (1)',
    category: 'Demographics',
    type: 'binary',
    cohortSummary: '65% Male / 35% Female',
    referenceLabel: 'Non-modifiable demographic',
    hasReferenceBand: false,
    isDemographic: true,
  },
  {
    key: 'ejection_fraction',
    label: 'Ejection Fraction',
    unit: '%',
    category: 'Laboratory & Hemodynamics',
    type: 'continuous',
    validationMin: 1,
    validationMax: 100,
    cohortSummary: 'Cohort 14–80% (Mean ~38.1%)',
    referenceRangeText: '50–70%',
    hasReferenceBand: true,
    evaluate: (val) => {
      if (val >= 50 && val <= 70) {
        return { state: 'within', label: 'Within ref (50–70%)', hint: 'Within configured systolic reference anchor (50–70%)' }
      }
      if ((val >= 40 && val < 50) || (val > 70 && val <= 75)) {
        return { state: 'borderline', label: 'Borderline (40–49% or >70%)', hint: 'Outside typical resting reference span (50–70%)' }
      }
      return { state: 'critical', label: val < 40 ? 'Outside bounds (<40%)' : 'Outside bounds (>75%)', hint: 'Markedly outside configured reference range (50–70%)' }
    },
  },
  {
    key: 'serum_creatinine',
    label: 'Serum Creatinine',
    unit: 'mg/dL',
    category: 'Laboratory & Hemodynamics',
    type: 'continuous',
    validationMin: 0.1,
    validationMax: 25,
    cohortSummary: 'Cohort 0.5–9.4 (Mean ~1.39 mg/dL)',
    referenceRangeText: '0.7–1.3 mg/dL',
    hasReferenceBand: true,
    evaluate: (val) => {
      if (val >= 0.7 && val <= 1.3) {
        return { state: 'within', label: 'Within ref (0.7–1.3 mg/dL)', hint: 'Within configured serum creatinine reference (0.7–1.3 mg/dL)' }
      }
      if ((val >= 0.5 && val < 0.7) || (val > 1.3 && val <= 1.9)) {
        return { state: 'borderline', label: 'Borderline (1.31–1.9 mg/dL)', hint: 'Mildly outside typical adult serum creatinine bounds (0.7–1.3)' }
      }
      return { state: 'critical', label: val > 1.9 ? 'Outside bounds (>1.9 mg/dL)' : 'Outside bounds (<0.5 mg/dL)', hint: 'Substantially outside configured creatinine reference (0.7–1.3 mg/dL)' }
    },
  },
  {
    key: 'serum_sodium',
    label: 'Serum Sodium',
    unit: 'mEq/L',
    category: 'Laboratory & Hemodynamics',
    type: 'continuous',
    validationMin: 50,
    validationMax: 200,
    cohortSummary: 'Cohort 113–148 (Mean ~136.6 mEq/L)',
    referenceRangeText: '135–145 mEq/L',
    hasReferenceBand: true,
    evaluate: (val) => {
      if (val >= 135 && val <= 145) {
        return { state: 'within', label: 'Within ref (135–145 mEq/L)', hint: 'Within configured serum sodium reference (135–145 mEq/L)' }
      }
      if ((val >= 130 && val < 135) || (val > 145 && val <= 150)) {
        return { state: 'borderline', label: 'Borderline (130–134 / 146–150)', hint: 'Borderline relative to sodium reference span (135–145 mEq/L)' }
      }
      return { state: 'critical', label: val < 130 ? 'Outside bounds (<130 mEq/L)' : 'Outside bounds (>150 mEq/L)', hint: 'Markedly outside configured sodium reference (135–145 mEq/L)' }
    },
  },
  {
    key: 'platelets',
    label: 'Platelets',
    unit: 'cells/µL',
    category: 'Laboratory & Hemodynamics',
    type: 'continuous',
    validationMin: 1,
    validationMax: 1500000,
    cohortSummary: 'Cohort 25.1k–850k (Mean ~263,358)',
    referenceRangeText: '150k–450k cells/µL',
    hasReferenceBand: true,
    evaluate: (val) => {
      if (val >= 150000 && val <= 450000) {
        return { state: 'within', label: 'Within ref (150k–450k)', hint: 'Within configured platelet reference range (150k–450k cells/µL)' }
      }
      if ((val >= 100000 && val < 150000) || (val > 450000 && val <= 550000)) {
        return { state: 'borderline', label: 'Borderline (100k–149k / 451k–550k)', hint: 'Borderline relative to platelet reference (150k–450k)' }
      }
      return { state: 'critical', label: val < 100000 ? 'Outside bounds (<100k)' : 'Outside bounds (>550k)', hint: 'Outside configured platelet reference (150k–450k cells/µL)' }
    },
  },
  {
    key: 'creatinine_phosphokinase',
    label: 'Creatinine Phosphokinase',
    unit: 'mcg/L',
    category: 'Laboratory & Hemodynamics',
    type: 'continuous',
    validationMin: 1,
    validationMax: 10000,
    cohortSummary: 'Cohort 23–7,861 (Median ~250 mcg/L)',
    referenceRangeText: '10–120 mcg/L',
    hasReferenceBand: true,
    evaluate: (val) => {
      if (val >= 10 && val <= 120) {
        return { state: 'within', label: 'Within ref (10–120 mcg/L)', hint: 'Within resting CPK reference (10–120 mcg/L)' }
      }
      if (val > 120 && val <= 300) {
        return { state: 'borderline', label: 'Borderline (121–300 mcg/L)', hint: 'Mildly above typical resting CPK range (10–120 mcg/L)' }
      }
      return { state: 'critical', label: val < 10 ? 'Outside bounds (<10 mcg/L)' : 'Outside bounds (>300 mcg/L)', hint: 'Outside configured resting CPK anchor (10–120 mcg/L)' }
    },
  },
  { key: 'anaemia', label: 'Anaemia', unit: 'Binary (0 / 1)', category: 'Clinical History', type: 'binary', cohortSummary: '43% cohort prevalence', hasReferenceBand: false },
  { key: 'diabetes', label: 'Diabetes', unit: 'Binary (0 / 1)', category: 'Clinical History', type: 'binary', cohortSummary: '42% cohort prevalence', hasReferenceBand: false },
  { key: 'high_blood_pressure', label: 'High Blood Pressure', unit: 'Binary (0 / 1)', category: 'Clinical History', type: 'binary', cohortSummary: '35% cohort prevalence', hasReferenceBand: false },
  { key: 'smoking', label: 'Smoking', unit: 'Binary (0 / 1)', category: 'Clinical History', type: 'binary', cohortSummary: '32% cohort prevalence', hasReferenceBand: false },
]

const BIOMARKER_MAP = Object.fromEntries(BIOMARKER_CONFIG.map((item) => [item.key, item]))

/**
 * Evaluate informational reference indicator state for a numeric field.
 * Returns { state: 'empty' | 'neutral' | 'within' | 'borderline' | 'critical', label, hint }.
 */
export function evaluateReferenceRange(fieldKey, rawVal) {
  const cfg = BIOMARKER_MAP[fieldKey]
  const rawStr = String(rawVal ?? '').trim()
  if (!cfg || rawStr === '') {
    return { state: 'empty', label: '', hint: 'No value entered' }
  }

  const num = Number(rawStr)
  if (!Number.isFinite(num)) {
    return { state: 'empty', label: '', hint: 'Enter a numeric value' }
  }

  if (
    typeof cfg.validationMin === 'number' &&
    typeof cfg.validationMax === 'number' &&
    (num < cfg.validationMin || num > cfg.validationMax)
  ) {
    return {
      state: 'neutral',
      label: `Valid input range: ${cfg.validationMin.toLocaleString()}–${cfg.validationMax.toLocaleString()}`,
      hint: 'Outside form input validation limits',
    }
  }

  if (!cfg.hasReferenceBand || typeof cfg.evaluate !== 'function') {
    return {
      state: 'neutral',
      label: cfg.referenceLabel || 'Recorded contextual value',
      hint: cfg.cohortSummary || 'Contextual baseline input',
    }
  }

  return cfg.evaluate(num)
}

/**
 * Count strictly which of the 11 Logistic Regression features pass
 * DoctorDashboard's exact frontend validation rules.
 */
export function countValidatedBiomarkers(formData) {
  if (!formData) return 0
  let count = 0

  const numericBounds = [
    ['age', 1, 120],
    ['ejection_fraction', 1, 100],
    ['serum_creatinine', 0.1, 25],
    ['serum_sodium', 50, 200],
    ['platelets', 1, 1500000],
    ['creatinine_phosphokinase', 1, 10000],
  ]

  for (const [key, min, max] of numericBounds) {
    const rawStr = String(formData[key] ?? '').trim()
    const num = Number(rawStr)
    if (rawStr !== '' && Number.isFinite(num) && num >= min && num <= max) {
      count += 1
    }
  }

  for (const key of ['sex', 'anaemia', 'diabetes', 'high_blood_pressure', 'smoking']) {
    if (formData[key] === 0 || formData[key] === 1) {
      count += 1
    }
  }

  return count
}
