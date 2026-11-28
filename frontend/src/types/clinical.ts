export type RiskTier = 'low' | 'moderate' | 'high'

export type ReferenceState = 'empty' | 'neutral' | 'within' | 'borderline' | 'critical'

export interface ReferenceRangeStatus {
  state: ReferenceState
  label: string
  hint?: string
}

export interface DoctorUser {
  doctorId?: string | number | null
  doctor_id?: string | number | null
  name?: string
  full_name?: string
  email?: string
  role?: string
  licenseNumber?: string
  license_number?: string
  specialty?: string
  medical_degree?: string
  verification_status?: string
  avatarInitials?: string
  profilePhotoUrl?: string | null
  profile_photo_url?: string | null
}

export interface FeatureContribution {
  feature: string
  label: string
  unit?: string
  feature_type?: 'continuous' | 'binary' | string
  modifiable?: boolean
  patient_value?: number | string
  display_value: string
  cohort_mean?: number | null
  standardized_value?: number
  coefficient?: number
  contribution: number
  abs_contribution?: number
  direction?: string
  impact?: string
}

export interface AssessmentRecord {
  id?: string | number
  doctorId?: string | number
  doctor_id?: string | number
  patientReferenceId?: string
  assessmentCode?: string
  predictedProbability?: number | null
  riskLabel?: string
  predictedClass?: number | null
  createdAt?: string
}

export interface NavItemConfig {
  id: string
  label: string
  badge?: string | null
}
