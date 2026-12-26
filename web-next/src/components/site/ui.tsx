import type { CSSProperties, ReactNode } from 'react'

type ButtonProps = { children?: ReactNode; size?: 'sm' | 'md' | 'lg'; variant?: 'primary' | 'outline' }

export function Button({ children, size = 'md', variant = 'primary' }: ButtonProps) {
  return (
    <span className={`site-btn site-btn-${variant} site-btn-${size}`}>
      {children}
    </span>
  )
}

const BADGE: Record<string, [string, string]> = {
  ok: ['var(--ok-soft)', 'var(--ok-ink)'],
  warn: ['var(--warn-soft)', 'var(--warn-ink)'],
  info: ['var(--info-soft)', 'var(--info)'],
  neutral: ['var(--soft)', 'var(--text-2)'],
}

export function Badge({ children, variant = 'neutral' }: { children?: ReactNode; variant?: string }) {
  const [bg, ink] = BADGE[variant] ?? BADGE.neutral
  return (
    <span className="site-badge" style={{ background: bg, color: ink }}>
      {children}
    </span>
  )
}

const RUN: Record<string, [string, string]> = {
  s: ['succeeded', 'var(--ok-bar)'],
  w: ['slow', 'var(--warn-bar)'],
  f: ['failed', 'var(--bad)'],
  k: ['skipped', ''],
}

export function RunStrip({ runs, size = 'md' }: { runs: string[]; size?: string }) {
  const failed = runs.filter((r) => r === 'f').length
  const height = size === 'sm' ? 16 : 22
  return (
    <div
      role="img"
      aria-label={`Last ${runs.length} runs: ${failed} failed`}
      style={{ display: 'flex', alignItems: 'center', gap: 2 }}
    >
      {runs.map((r, i) => {
        const [label, color] = RUN[r] ?? RUN.s
        return (
          <span
            key={i}
            title={`Run ${i + 1}: ${label}`}
            style={{
              boxSizing: 'border-box',
              flexShrink: 0,
              borderRadius: 2,
              height,
              width: 8,
              background: color || 'transparent',
              border: color ? 0 : '1px solid var(--skip-line)',
            }}
          />
        )
      })}
    </div>
  )
}

// Heights of the Observatory pictures, which are all 2880 wide. They keep the
// page from moving while a picture loads.
const SHOT_HEIGHTS = { home: 1800, query: 1800, table: 1800, branches: 1800, runs: 1520, tables: 1120, sources: 1120 }

/** A picture of Observatory in the reader's theme. A section that is always dark passes `dark`. */
export function Shot({ name, alt, dark = false, style }: { name: keyof typeof SHOT_HEIGHTS; alt: string; dark?: boolean; style?: CSSProperties }) {
  // The hidden one of the two is lazy, so the browser does not fetch it.
  const picture = (theme: string, className: string) => (
    <img src={`/site/observatory-${name}-${theme}.webp`} className={className} alt={alt} width={2880} height={SHOT_HEIGHTS[name]} loading="lazy" style={style} />
  )
  if (dark) return picture('dark', 'shot')
  return (
    <>
      {picture('light', 'shot shot-light')}
      {picture('dark', 'shot shot-dark')}
    </>
  )
}
