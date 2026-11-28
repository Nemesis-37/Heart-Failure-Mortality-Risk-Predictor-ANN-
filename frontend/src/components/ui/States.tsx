import type React from 'react'
import { AlertCircle, CheckCircle2, Info, X, type LucideIcon } from 'lucide-react'
import { SecondaryButton } from './Buttons.tsx'

export interface LoadingStateProps {
  title?: string
  description?: string
  compact?: boolean
}

export interface SkeletonBlockProps {
  height?: string
  className?: string
}

export interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  actions?: React.ReactNode
  className?: string
}

export interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
  retryDisabled?: boolean
  className?: string
}

export interface NotificationToastProps {
  tone?: 'info' | 'success' | 'warning' | 'error'
  message?: string | null
  onDismiss?: () => void
}

/**
 * Calm clinical ECG processing indicator — clearly communicates that
 * backend inference is executing without faking progress or live telemetry.
 */
export function LoadingState({
  title = 'Computing Clinical Risk Assessment',
  description = 'Validating 11 biomarkers and computing Logistic Regression feature contributions...',
  compact = false,
}: LoadingStateProps) {
  return (
    <div className={`np-loading-state ${compact ? 'is-compact' : ''}`} role="status" aria-live="polite">
      <div className="np-ecg-loader-track" aria-hidden="true">
        <svg viewBox="0 0 260 44" className="np-ecg-loader-svg" fill="none">
          <path
            d="M0 24 L52 24 L64 24 Q70 18 76 24 L92 24 L99 30 L106 6 L114 38 L121 20 L127 24 Q138 15 149 24 L260 24"
            stroke="url(#npLoaderGrad)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="np-ecg-loader-path"
          />
          <defs>
            <linearGradient id="npLoaderGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity="0.15" />
              <stop offset="50%" stopColor="var(--accent-cyan)" stopOpacity="1" />
              <stop offset="100%" stopColor="var(--accent-violet)" stopOpacity="0.25" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      <div className="np-loading-title">{title}</div>
      {description && <p className="np-loading-desc">{description}</p>}
    </div>
  )
}

export function SkeletonBlock({ height = '80px', className = '' }: SkeletonBlockProps) {
  return <div className={`np-skeleton-block ${className}`} style={{ height }} aria-hidden="true" />
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actions,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`np-empty-state ${className}`}>
      {Icon && (
        <div className="np-empty-icon-halo" aria-hidden="true">
          <Icon size={26} strokeWidth={1.75} />
        </div>
      )}
      <h3 className="np-empty-title">{title}</h3>
      {description && <p className="np-empty-desc">{description}</p>}
      {actions && <div className="np-empty-actions">{actions}</div>}
    </div>
  )
}

export function ErrorState({
  title = 'Unable to Complete Request',
  message,
  onRetry,
  retryDisabled = false,
  className = '',
}: ErrorStateProps) {
  return (
    <div className={`np-error-banner ${className}`} role="alert">
      <AlertCircle size={18} strokeWidth={2} className="np-error-icon" aria-hidden="true" />
      <div className="np-error-copy">
        <strong>{title}: </strong>
        <span>{message}</span>
      </div>
      {onRetry && (
        <SecondaryButton size="sm" onClick={onRetry} disabled={retryDisabled}>
          Retry
        </SecondaryButton>
      )}
    </div>
  )
}

export function NotificationToast({
  tone = 'info',
  message,
  onDismiss,
}: NotificationToastProps) {
  if (!message) return null
  const IconComp = tone === 'success' ? CheckCircle2 : tone === 'error' || tone === 'warning' ? AlertCircle : Info

  return (
    <div className={`np-toast np-toast-${tone}`} role="status" aria-live="polite">
      <IconComp size={16} strokeWidth={2} aria-hidden="true" />
      <span className="np-toast-msg">{message}</span>
      {onDismiss && (
        <button type="button" className="np-toast-close" onClick={onDismiss} aria-label="Dismiss notification">
          <X size={14} strokeWidth={2.2} />
        </button>
      )}
    </div>
  )
}
