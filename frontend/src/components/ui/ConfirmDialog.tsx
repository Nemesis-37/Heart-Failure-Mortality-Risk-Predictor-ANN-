import React, { useEffect, useId, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { DangerButton, PrimaryButton, SecondaryButton } from './Buttons.tsx'

export interface ModalDialogProps {
  open: boolean
  onClose: () => void
  titleId?: string
  maxWidth?: string
  role?: 'dialog' | 'alertdialog'
  className?: string
  children: React.ReactNode
}

export interface ModalCloseButtonProps {
  onClick: () => void
  label?: string
}

/**
 * Accessible animated modal & confirmation dialog primitive.
 * Enforces Escape key close, scrim click close, focus capture on open,
 * Tab loop trapping, and restoration of trigger focus on close.
 */
export function ModalDialog({
  open,
  onClose,
  titleId,
  maxWidth = '560px',
  role = 'dialog',
  className = '',
  children,
}: ModalDialogProps) {
  const panelRef = useRef<HTMLDivElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open || typeof document === 'undefined') return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    const prevOverflow = document.body?.style?.overflow
    if (document.body) document.body.style.overflow = 'hidden'

    const timer = setTimeout(() => {
      if (panelRef.current) {
        const focusable = panelRef.current.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
        if (focusable && typeof focusable.focus === 'function') {
          focusable.focus()
        } else if (typeof panelRef.current.focus === 'function') {
          panelRef.current.focus()
        }
      }
    }, 30)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        onClose()
        return
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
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
    window.addEventListener('keydown', onKeyDown)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
      if (document.body) document.body.style.overflow = prevOverflow || ''
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus()
      }
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="np-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            ref={panelRef}
            role={role}
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            style={{ maxWidth }}
            className={['np-modal-panel', className].filter(Boolean).join(' ')}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function ModalCloseButton({ onClick, label = 'Close dialog' }: ModalCloseButtonProps) {
  return (
    <button type="button" className="np-modal-close-btn" onClick={onClick} aria-label={label}>
      <X size={18} strokeWidth={2} aria-hidden="true" />
    </button>
  )
}

export interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  kicker?: string
  description?: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
  loading?: boolean
  children?: React.ReactNode
}

/**
 * ConfirmDialog
 * =============
 * Standardized alertdialog preset built atop ModalDialog with semantic Confirm/Cancel actions.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  kicker = 'Confirmation Required',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  children,
}: ConfirmDialogProps) {
  const titleId = useId()
  const ConfirmBtn = tone === 'danger' ? DangerButton : PrimaryButton

  return (
    <ModalDialog
      open={open}
      onClose={() => {
        if (!loading) onClose()
      }}
      titleId={titleId}
      role="alertdialog"
      maxWidth="460px"
    >
      <div className="np-modal-header">
        <div>
          {kicker && <span className="np-modal-kicker">{kicker}</span>}
          <h3 id={titleId} className="np-modal-title">
            {title}
          </h3>
        </div>
        <ModalCloseButton
          onClick={() => {
            if (!loading) onClose()
          }}
        />
      </div>

      <div className="np-modal-body">
        {description && (
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            {description}
          </p>
        )}
        {children}
      </div>

      <div className="np-modal-footer">
        <SecondaryButton onClick={onClose} disabled={loading}>
          {cancelLabel}
        </SecondaryButton>
        <ConfirmBtn onClick={onConfirm} loading={loading} disabled={loading}>
          {confirmLabel}
        </ConfirmBtn>
      </div>
    </ModalDialog>
  )
}
