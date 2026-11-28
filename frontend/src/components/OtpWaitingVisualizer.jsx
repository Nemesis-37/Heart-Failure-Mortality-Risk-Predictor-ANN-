import React, { useState, useEffect } from 'react'
import { Clock, MailCheck } from 'lucide-react'

const VERIFICATION_STEPS = [
  { text: '6-digit cryptographic code generated with PBKDF2-SHA256 verification.', tag: 'STEP 1 • HASHED OTP' },
  { text: 'Dispatched via TLS-encrypted SMTP transport to your institutional inbox.', tag: 'STEP 2 • TLS DISPATCH' },
  { text: 'Upon verification, credentials enter hospital administrator review.', tag: 'STEP 3 • CREDENTIAL QUEUE' },
]

export default function OtpWaitingVisualizer() {
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return undefined
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      return undefined
    }
    const interval = setInterval(() => {
      setIdx((prev) => (prev + 1) % VERIFICATION_STEPS.length)
    }, 4500)
    return () => clearInterval(interval)
  }, [paused])

  const current = VERIFICATION_STEPS[idx]

  return (
    <div
      className="otp-visual-container"
      aria-label="Verification Security Protocol Overview"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="auth-pulse-dot" style={{ background: 'var(--accent-cyan)', boxShadow: '0 0 8px var(--accent-cyan)' }} />
          <span style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', color: 'var(--accent-cyan)', textTransform: 'uppercase' }}>
            VERIFICATION PROTOCOL
          </span>
        </div>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
          5m TTL
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.25rem 0' }}>
        <div
          style={{
            width: '72px',
            height: '72px',
            borderRadius: '20px',
            background: 'var(--accent-cyan-soft)',
            border: '1px solid var(--border-glow)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-cyan)',
          }}
          aria-hidden="true"
        >
          <MailCheck size={32} strokeWidth={1.75} />
        </div>
      </div>

      <div className="otp-quotes-card">
        <div className="otp-quotes-header">
          <span className="otp-quotes-label">
            <Clock size={12} aria-hidden="true" />
            <span>{current.tag}</span>
          </span>
          <span className="otp-quotes-counter">
            {idx + 1}/{VERIFICATION_STEPS.length}
          </span>
        </div>
        <div className="otp-quote-text fade-in">
          {current.text}
        </div>
      </div>
    </div>
  )
}
