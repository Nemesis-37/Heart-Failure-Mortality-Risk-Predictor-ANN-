import { useId, useState } from 'react'
import { HelpCircle } from 'lucide-react'

export interface ClinicalTooltipProps {
  text?: string
  label?: string
}

/**
 * ClinicalTooltip
 * ===============
 * Keyboard-accessible, hover-triggered clinical parameter hint tooltip.
 */
export default function ClinicalTooltip({
  text,
  label = 'Clinical parameter information',
}: ClinicalTooltipProps) {
  const tooltipId = useId()
  const [open, setOpen] = useState(false)

  if (!text) return null

  return (
    <span
      className="np-tooltip-anchor"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="np-tooltip-trigger"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
        onClick={(e) => {
          e.preventDefault()
          setOpen((v) => !v)
        }}
      >
        <HelpCircle size={13} strokeWidth={2} aria-hidden="true" />
      </button>
      {open && (
        <span id={tooltipId} role="tooltip" className="np-tooltip-bubble">
          {text}
        </span>
      )}
    </span>
  )
}
