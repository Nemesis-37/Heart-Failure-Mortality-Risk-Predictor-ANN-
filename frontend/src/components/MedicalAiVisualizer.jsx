import React, { useState, useEffect } from 'react'
import { Activity, Info } from 'lucide-react'

const ROTATING_MESSAGES = [
  {
    title: 'Calibrated Cardiac Risk Intelligence',
    subtitle: 'Transparent patient-specific contribution breakdown across 11 admission biomarkers',
    tag: 'CLINICAL INFERENCE',
    color: 'var(--accent-cyan)',
  },
  {
    title: 'Logistic Regression Production Pipeline',
    subtitle: 'Interpretable z-score scaled log-odds contributions with verifiable linear reconstruction',
    tag: 'INTERPRETABLE MODEL',
    color: 'var(--risk-low)',
  },
  {
    title: 'Evidence-Informed Decision Support',
    subtitle: 'Trained on UCI Clinical Records (299 patients) with post-baseline leakage excluded',
    tag: 'CARDIOLOGY PROTOCOL',
    color: 'var(--accent-violet)',
  },
]

const SAMPLE_BIOMARKERS = [
  { label: 'LVEF', value: '38%', desc: 'Ejection Fraction' },
  { label: 'Creatinine', value: '1.1 mg/dL', desc: 'Renal Marker' },
  { label: 'CPK Enzyme', value: '250 mcg/L', desc: 'Muscle Enzyme' },
  { label: 'Serum Sodium', value: '137 mEq/L', desc: 'Electrolyte Balance' },
]

export default function MedicalAiVisualizer() {
  const [activeMessageIndex, setActiveMessageIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return undefined
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
      return undefined
    }
    const timer = setInterval(() => {
      setActiveMessageIndex((prev) => (prev + 1) % ROTATING_MESSAGES.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [paused])

  const currentMsg = ROTATING_MESSAGES[activeMessageIndex]

  return (
    <section
      className="med-ai-visualizer-card"
      aria-label="Clinical Intelligence Illustrative Architecture Motif"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="med-ai-glow" aria-hidden="true" />
      <div className="med-ai-grid" aria-hidden="true" />

      <div className="med-ai-header">
        <div className="med-ai-pulse-group">
          <div className="med-ai-heart-indicator" style={{ background: 'var(--accent-cyan-soft)', borderColor: 'var(--border-glow)' }}>
            <Activity size={17} style={{ color: 'var(--accent-cyan)' }} aria-hidden="true" />
          </div>
          <div>
            <div className="med-ai-status-label">
              <span className="med-ai-live-dot" aria-hidden="true" />
              NEURAL PULSE MOTIF
            </div>
            <div className="med-ai-rhythm-text">Illustrative Signal Visualization</div>
          </div>
        </div>

        <div className="med-ai-telemetry-stats">
          <div className="med-ai-model-pill">
            <span className="med-ai-pill-dot" aria-hidden="true" />
            <span>Logistic Regression</span>
          </div>
        </div>
      </div>

      {/* Decorative ECG Motif (strictly aesthetic) */}
      <div className="med-ai-ecg-container" aria-hidden="true">
        <div className="med-ai-oscilloscope-grid" />
        <svg className="med-ai-ecg-svg" viewBox="0 0 600 120" preserveAspectRatio="none">
          <defs>
            <linearGradient id="ecgGlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0072FF" stopOpacity="0.25" />
              <stop offset="45%" stopColor="#00F0FF" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          <line x1="0" y1="60" x2="600" y2="60" stroke="rgba(0, 240, 255, 0.10)" strokeDasharray="4 4" />
          <path
            className="med-ai-ecg-trace"
            d="M 0,60 L 40,60 Q 50,52 60,60 L 75,60 L 85,72 L 95,12 L 105,95 L 115,50 L 125,60 Q 145,40 165,60 L 240,60 Q 250,52 260,60 L 275,60 L 285,72 L 295,12 L 305,95 L 315,50 L 325,60 Q 345,40 365,60 L 440,60 Q 450,52 460,60 L 475,60 L 485,72 L 495,12 L 505,95 L 515,50 L 525,60 Q 545,40 565,60 L 600,60"
            fill="none"
            stroke="url(#ecgGlowGrad)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Reference Biomarker Examples */}
      <div className="med-ai-biomarkers-header">
        <span className="med-ai-biomarkers-title">Example Baseline Variables</span>
        <span className="med-ai-biomarkers-subtitle">(Illustrative Reference Only)</span>
      </div>
      <div className="med-ai-biomarkers-grid">
        {SAMPLE_BIOMARKERS.map((item) => (
          <div key={item.label} className="med-ai-biomarker-pill" style={{ animation: 'none' }}>
            <div className="med-ai-pill-top">
              <span className="med-ai-biomarker-name">{item.label}</span>
              <span className="med-ai-biomarker-val font-mono">{item.value}</span>
            </div>
            <div className="med-ai-biomarker-desc">{item.desc}</div>
          </div>
        ))}
      </div>

      {/* Rotating Platform Highlights */}
      <div className="med-ai-carousel-section">
        <div className="med-ai-carousel-indicator-row">
          <span className="med-ai-carousel-badge" style={{ borderColor: currentMsg.color, color: currentMsg.color }}>
            {currentMsg.tag}
          </span>
          <div className="med-ai-carousel-dots">
            {ROTATING_MESSAGES.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`med-ai-dot ${i === activeMessageIndex ? 'active' : ''}`}
                onClick={() => setActiveMessageIndex(i)}
                aria-label={`Highlight slide ${i + 1}`}
                aria-pressed={i === activeMessageIndex}
              />
            ))}
          </div>
        </div>
        <div className="med-ai-carousel-content" key={activeMessageIndex}>
          <h4 className="med-ai-carousel-title">{currentMsg.title}</h4>
          <p className="med-ai-carousel-sub">{currentMsg.subtitle}</p>
        </div>
      </div>

      <div className="med-ai-safety-notice" role="note">
        <Info size={14} style={{ flexShrink: 0, marginTop: '1px' }} aria-hidden="true" />
        <span>
          <strong>Educational Prototype:</strong> Waveform and example figures are purely illustrative visual design elements, not real-time patient telemetry.
        </span>
      </div>
    </section>
  )
}
