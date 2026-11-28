import React from 'react'
import { AlertCircle } from 'lucide-react'
import ClinicalTooltip from './ClinicalTooltip.tsx'
import ReferenceRangeIndicator from './ReferenceRangeIndicator.tsx'
import type { ReferenceRangeStatus } from '../../types/clinical.ts'

export interface ClinicalInputProps {
  id?: string
  label: string
  unit?: string
  required?: boolean
  tooltip?: string
  error?: string
  errorId?: string
  referenceStatus?: ReferenceRangeStatus | null
  children: React.ReactNode
  className?: string
}

/**
 * ClinicalInput / BiomarkerInput
 * ==============================
 * Standardized clinical biomarker field wrapper ensuring consistent spacing,
 * units alongside labels, optional ClinicalTooltip guidance, required indicator,
 * dynamic 2px bottom reference-range indicator, and inline error feedback.
 */
export default function ClinicalInput({
  id,
  label,
  unit,
  required = true,
  tooltip,
  error,
  errorId,
  referenceStatus = null,
  children,
  className = '',
}: ClinicalInputProps) {
  return (
    <div className={['np-field', error ? 'np-field-invalid' : '', className].filter(Boolean).join(' ')}>
      <div className="np-field-label-row">
        <label className="np-field-label" htmlFor={id}>
          <span>{label}</span>
          {required ? (
            <span className="np-req-mark" title="Required field" aria-hidden="true">
              *
            </span>
          ) : (
            <span className="np-opt-tag">Optional</span>
          )}
          {tooltip && <ClinicalTooltip text={tooltip} label={`${label} clinical guidance`} />}
        </label>
        {unit && <span className="np-field-unit np-tabular">{unit}</span>}
      </div>

      {referenceStatus ? (
        <div className="np-biomarker-input-shell">
          {children}
          <ReferenceRangeIndicator status={referenceStatus} />
        </div>
      ) : (
        children
      )}

      {error && (
        <span id={errorId} className="np-field-error" role="alert">
          <AlertCircle size={13} strokeWidth={2.2} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </span>
      )}
    </div>
  )
}

export const BiomarkerInput = ClinicalInput

export interface ClinicalSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  id: string
  label: string
  required?: boolean
  tooltip?: string
  error?: string
  errorId?: string
  containerClassName?: string
  children: React.ReactNode
}

/**
 * ClinicalSelect
 * ==============
 * Standardized native <select> primitive sharing ClinicalInput label/error/tooltip
 * semantics and 44px mobile touch sizing.
 */
export function ClinicalSelect({
  id,
  label,
  required = false,
  tooltip,
  error,
  errorId,
  containerClassName = '',
  className = '',
  children,
  ...rest
}: ClinicalSelectProps) {
  return (
    <ClinicalInput
      id={id}
      label={label}
      required={required}
      tooltip={tooltip}
      error={error}
      errorId={errorId}
      className={containerClassName}
    >
      <select
        id={id}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error && errorId ? errorId : undefined}
        className={['np-select', error ? 'has-error' : '', className].filter(Boolean).join(' ')}
        {...rest}
      >
        {children}
      </select>
    </ClinicalInput>
  )
}
