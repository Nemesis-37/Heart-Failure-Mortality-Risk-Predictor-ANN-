export interface AmbientBackgroundProps {
  variant?: 'portal' | 'auth' | string
}

/**
 * AmbientBackground
 * =================
 * Neural Pulse subtle architectural background:
 * - Obsidian deep void canvas
 * - Masked architectural coordinate dot matrix (fades softly toward edges)
 * - Two restrained blurry aurora orbs animated purely via transform & opacity
 * - Automatically paused/disabled under prefers-reduced-motion
 */
export default function AmbientBackground({ variant = 'portal' }: AmbientBackgroundProps) {
  return (
    <div className={`np-ambient-root np-ambient-${variant}`} aria-hidden="true">
      <div className="np-arch-grid" />
      <div className="np-aurora np-aurora-cyan" />
      <div className="np-aurora np-aurora-violet" />
    </div>
  )
}
