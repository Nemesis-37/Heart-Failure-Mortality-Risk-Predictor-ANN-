import React from 'react'
import { HeartHandshake, Info, ShieldCheck } from 'lucide-react'
import { getSupportiveGuidance } from '../utils/supportiveGuidance.js'
import { GlassCard, StatusBadge } from './ui/index.js'

export default function PatientSupportCard({ probability }) {
  if (probability === null || probability === undefined || Number.isNaN(Number(probability))) {
    return null
  }

  const guidance = getSupportiveGuidance(probability)
  if (!guidance) return null

  const pct = (Number(probability) <= 1.0 ? Number(probability) * 100 : Number(probability)).toFixed(1)

  return (
    <GlassCard className="pr-section-card" aria-label="Patient Support and Guidance">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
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
            <HeartHandshake size={18} strokeWidth={1.9} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Patient Support &amp; Guidance
            </h3>
            <span style={{ fontSize: '0.76rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>
              {guidance.category} &bull; {guidance.label}
            </span>
          </div>
        </div>

        <StatusBadge tone="neutral" size="sm">
          <span className="np-tabular">Model Estimate: {pct}%</span>
        </StatusBadge>
      </div>

      <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.45rem', lineHeight: 1.4 }}>
        {guidance.headline}
      </div>

      <p style={{ margin: '0 0 0.9rem', fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
        {guidance.message}
      </p>

      {guidance.practicalFocus && guidance.practicalFocus.length > 0 && (
        <div
          style={{
            background: 'var(--surface-subtle)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '0.8rem 1rem',
            marginBottom: '0.8rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.71rem',
              fontWeight: 700,
              color: 'var(--accent-cyan)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginBottom: '0.35rem',
            }}
          >
            <ShieldCheck size={13} aria-hidden="true" />
            <span>Recommended Clinical Communication Focus</span>
          </div>
          <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            {guidance.practicalFocus.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
        <Info size={13} strokeWidth={2} style={{ flexShrink: 0 }} aria-hidden="true" />
        <span>
          Supportive educational text only. Does not replace physician diagnosis or personalized medical therapy.
        </span>
      </div>
    </GlassCard>
  )
}
