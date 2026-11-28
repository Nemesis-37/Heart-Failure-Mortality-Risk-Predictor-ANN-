import React from 'react'
import { motion } from 'motion/react'

export interface PageTransitionProps {
  pageKey: string
  children: React.ReactNode
  className?: string
}

/**
 * PageTransition
 * ==============
 * Critically damped Apple-fluid page entrance wrapper.
 * Honors MotionConfig reducedMotion="user" and SSR cleanly.
 */
export default function PageTransition({ pageKey, children, className = '' }: PageTransitionProps) {
  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  )
}
