import React from 'react'

export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean
  size?: ButtonSize
  fullWidth?: boolean
  children?: React.ReactNode
}

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  children?: React.ReactNode
}

function buildBtnClass(variant: string, size: ButtonSize, fullWidth: boolean, className: string) {
  return ['np-btn', variant, `np-btn-${size}`, fullWidth ? 'np-btn-full' : '', className]
    .filter(Boolean)
    .join(' ')
}

export function PrimaryButton({
  children,
  loading = false,
  disabled = false,
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  ...rest
}: ActionButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buildBtnClass('np-btn-primary', size, fullWidth, className)}
      {...rest}
    >
      {loading && <span className="np-btn-spinner" aria-hidden="true" />}
      {children}
    </button>
  )
}

export const PrimaryActionButton = PrimaryButton

export function SecondaryButton({
  children,
  loading = false,
  disabled = false,
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  ...rest
}: ActionButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buildBtnClass('np-btn-secondary', size, fullWidth, className)}
      {...rest}
    >
      {loading && <span className="np-btn-spinner" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function DangerButton({
  children,
  loading = false,
  disabled = false,
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  ...rest
}: ActionButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buildBtnClass('np-btn-danger', size, fullWidth, className)}
      {...rest}
    >
      {loading && <span className="np-btn-spinner" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function IconButton({
  children,
  label,
  className = '',
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={['np-icon-btn', className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </button>
  )
}
