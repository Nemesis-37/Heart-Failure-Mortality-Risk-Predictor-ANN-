import React from 'react'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext.jsx'

/**
 * @param {{
 *   className?: string,
 *   style?: import('react').CSSProperties,
 *   title?: string,
 * }} props
 */
export default function ThemeToggle({ className = '', style = {}, title = '' }) {
  const { isDark, toggleTheme } = useTheme()
  const tooltipText = title || (isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode')

  return (
    <button
      type="button"
      className={`theme-toggle-btn ${isDark ? 'is-dark' : 'is-light'} ${className}`}
      onClick={toggleTheme}
      title={tooltipText}
      aria-label={tooltipText}
      style={style}
    >
      {isDark ? <Sun size={17} strokeWidth={1.9} aria-hidden="true" /> : <Moon size={17} strokeWidth={1.9} aria-hidden="true" />}
      <span className="sr-only">{isDark ? 'Dark Mode Active' : 'Light Mode Active'}</span>
    </button>
  )
}
