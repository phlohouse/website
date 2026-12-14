import { RoutedLink } from '../../RoutedLink'

export type StacksView = 'overview' | 'table' | 'charts' | 'checks' | 'talks' | 'method'

export const STACKS_SECTIONS: Array<{ id: StacksView; n: string; label: string; short: string; to: string; blurb: string }> = [
  { id: 'overview', n: '', label: 'Overview', short: 'Overview', to: '/stacks/', blurb: '' },
  { id: 'table', n: '01', label: 'The table', short: 'Table', to: '/stacks/table/', blurb: 'Every organisation, its stack and its sources. Search, filter, sort and open any row.' },
  { id: 'charts', n: '02', label: 'What the stacks show', short: 'Charts', to: '/stacks/charts/', blurb: 'Platforms by company size, typical stacks, the most-named tools in each layer, region and sector.' },
  { id: 'checks', n: '03', label: 'Checked against other sources', short: 'Checks', to: '/stacks/checks/', blurb: 'Job ads, Hacker News hiring posts, Stack Overflow surveys and recorded migrations.' },
  { id: 'talks', n: '04', label: 'Conference talks', short: 'Talks', to: '/stacks/talks/', blurb: 'Talk transcripts: who hosts the events, the moves speakers describe and the problems they raise.' },
  { id: 'method', n: '05', label: 'Sources and method', short: 'Method', to: '/stacks/method/', blurb: 'What counts as evidence, where the rows come from and the limits of the data.' },
]

// Old single-page anchors, so existing links still land on the right section.
export function sectionForHash(hash: string): StacksView | null {
  if (/^#(org-|stacks$)/.test(hash)) return 'table'
  if (/^#(charts$|c-)/.test(hash)) return 'charts'
  if (/^#(checks$|s-)/.test(hash)) return 'checks'
  if (/^#(talks$|t-)/.test(hash)) return 'talks'
  if (hash === '#method') return 'method'
  return null
}

export function sectionHref(hash: string): string {
  const v = sectionForHash(hash)
  const s = STACKS_SECTIONS.find((x) => x.id === v)
  return s ? `${s.to}${/^#(stacks|charts|checks|talks|method)$/.test(hash) ? '' : hash}` : hash
}

export function StacksNav({ current, compact }: { current: StacksView; compact?: boolean }) {
  return (
    <nav
      aria-label="Stacks research sections"
      className="tile-v stacks-nav"
      style={{ background: 'var(--card)', padding: compact ? '14px 20px' : '12px 20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 6px', position: 'sticky', top: 8, zIndex: 20 }}
    >
      {compact ? (
        <span style={{ fontSize: 13, fontWeight: 500, marginRight: 10, color: 'var(--foreground)' }}>Data stacks research</span>
      ) : null}
      {STACKS_SECTIONS.map((s) => {
        const on = s.id === current
        return (
          <RoutedLink
            key={s.id}
            to={s.to}
            aria-current={on ? 'page' : undefined}
            style={{
              fontSize: 13,
              padding: '6px 12px',
              borderRadius: 8,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
              color: on ? 'var(--foreground)' : 'var(--muted-foreground)',
              background: on ? 'var(--raised)' : 'transparent',
              border: `1px solid ${on ? 'var(--border-strong)' : 'transparent'}`,
            }}
          >
            {s.n ? <span className="mono" style={{ color: 'var(--faint)', marginRight: 6, fontSize: 11.5 }}>{s.n}</span> : null}
            <span className="stacks-nav-long">{s.label}</span>
            <span className="stacks-nav-short">{s.short}</span>
          </RoutedLink>
        )
      })}
    </nav>
  )
}

export function StacksSections({ stats }: { stats: Partial<Record<StacksView, string>> }) {
  return (
    <section className="tile-v" style={{ background: 'var(--background)', padding: 56, display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="eyebrow">Explore the research</span>
        <p className="big" style={{ margin: 0, fontSize: 30, lineHeight: 1.28, letterSpacing: '-0.02em', maxWidth: 900 }}>
          Five sections. <span style={{ color: 'var(--muted-foreground)' }}>Start with the table, or go straight to the evidence behind a finding.</span>
        </p>
      </div>
      <div className="g3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        {STACKS_SECTIONS.filter((s) => s.id !== 'overview').map((s) => (
          <RoutedLink
            key={s.id}
            to={s.to}
            className="stacks-card"
            style={{ background: 'var(--card)', border: '1px solid var(--border-card)', borderRadius: 12, padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 8, textDecoration: 'none', color: 'var(--foreground)' }}
          >
            <span className="mono" style={{ fontSize: 12, color: 'var(--faint)' }}>{s.n}</span>
            <span style={{ fontSize: 17, fontWeight: 500, letterSpacing: '-0.01em' }}>{s.label}</span>
            {stats[s.id] ? <span className="mono" style={{ fontSize: 12.5, color: 'var(--primary-ink)' }}>{stats[s.id]}</span> : null}
            <span style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--text-3)' }}>{s.blurb}</span>
            <span style={{ fontSize: 13, color: 'var(--primary-ink)', marginTop: 'auto' }}>Open →</span>
          </RoutedLink>
        ))}
      </div>
    </section>
  )
}

export function StacksPager({ current }: { current: StacksView }) {
  const i = STACKS_SECTIONS.findIndex((s) => s.id === current)
  const prev = STACKS_SECTIONS[i - 1]
  const next = STACKS_SECTIONS[i + 1]
  const cell = (s: (typeof STACKS_SECTIONS)[number] | undefined, dir: 'prev' | 'next') =>
    s ? (
      <RoutedLink
        to={s.to}
        style={{ flex: '1 1 260px', background: 'var(--card)', border: '1px solid var(--border-card)', borderRadius: 12, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 4, textDecoration: 'none', textAlign: dir === 'next' ? 'right' : 'left' }}
      >
        <span style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>{dir === 'prev' ? '← Previous' : 'Next →'}</span>
        <span style={{ fontSize: 15, color: 'var(--foreground)' }}>
          {s.n ? `${s.n} ` : ''}
          {s.label}
        </span>
      </RoutedLink>
    ) : (
      <span style={{ flex: '1 1 260px' }} />
    )
  return (
    <nav aria-label="Previous and next section" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {cell(prev, 'prev')}
      {cell(next, 'next')}
    </nav>
  )
}
