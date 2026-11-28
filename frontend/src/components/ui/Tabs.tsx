import React, { useId } from 'react'
import { motion } from 'motion/react'

export interface TabOption<T extends string = string> {
  id: T
  label: string
  badge?: string | number
}

export interface SegmentedTabsProps<T extends string = string> {
  items: ReadonlyArray<TabOption<T>>
  value: T
  onChange: (next: T) => void
  ariaLabel: string
  className?: string
}

/**
 * SegmentedTabs
 * =============
 * Accessible ARIA tablist using Motion layoutId pill highlight and Arrow/Home/End keyboard controls.
 */
export function SegmentedTabs<T extends string = string>({
  items,
  value,
  onChange,
  ariaLabel,
  className = '',
}: SegmentedTabsProps<T>) {
  const layoutKey = useId()

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (items.length === 0) return
    let nextIndex = -1
    if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % items.length
    else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + items.length) % items.length
    else if (e.key === 'Home') nextIndex = 0
    else if (e.key === 'End') nextIndex = items.length - 1

    if (nextIndex >= 0) {
      e.preventDefault()
      onChange(items[nextIndex].id)
      const parent = e.currentTarget.parentElement
      const buttons = parent?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      buttons?.[nextIndex]?.focus()
    }
  }

  return (
    <div role="tablist" aria-label={ariaLabel} className={['np-tabs-segment', className].filter(Boolean).join(' ')}>
      {items.map((item, idx) => {
        const isActive = item.id === value
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`np-tab-btn ${isActive ? 'is-active' : ''}`}
          >
            {isActive && (
              <motion.span
                layoutId={`np-tab-pill-${layoutKey}`}
                className="np-tab-active-bg"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                aria-hidden="true"
              />
            )}
            <span className="np-tab-label">{item.label}</span>
            {item.badge !== undefined && item.badge !== null && (
              <span className="np-tab-badge np-tabular">{item.badge}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export default SegmentedTabs
