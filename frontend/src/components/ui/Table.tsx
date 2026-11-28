import React from 'react'

export interface DataTableToolbarProps {
  children: React.ReactNode
  className?: string
  ariaLabel?: string
}

/**
 * DataTableToolbar
 * ================
 * Standardized Layer-2 filter and search control strip above clinical tables.
 */
export function DataTableToolbar({
  children,
  className = '',
  ariaLabel = 'Table controls and filters',
}: DataTableToolbarProps) {
  return (
    <div className={['np-controls-bar', className].filter(Boolean).join(' ')} role="region" aria-label={ariaLabel}>
      {children}
    </div>
  )
}

export interface DataTableShellProps {
  caption?: string
  className?: string
  children: React.ReactNode
}

/**
 * DataTableShell
 * ==============
 * Horizontally scrollable accessible table frame styled with Neural Pulse borders & tabular columns.
 */
export function DataTableShell({ caption, className = '', children }: DataTableShellProps) {
  return (
    <div className={['np-table-wrap', className].filter(Boolean).join(' ')}>
      <table className="np-table">
        {caption && <caption className="sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  )
}
