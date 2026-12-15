import { RoutedLink } from '../../RoutedLink'

export type StacksView = 'overview' | 'table' | 'platforms' | 'tools' | 'ideas' | 'change' | 'method'

export const STACKS_SECTIONS: Array<{ id: StacksView; n: string; label: string; short: string; to: string; blurb: string }> = [
  { id: 'overview', n: '', label: 'Overview', short: 'Overview', to: '/stacks/', blurb: '' },
  { id: 'table', n: '01', label: 'The table', short: 'Table', to: '/stacks/table/', blurb: 'Every organisation, its stack and its sources. Search, filter, sort and open any row.' },
  { id: 'platforms', n: '02', label: 'Platforms', short: 'Platforms', to: '/stacks/platforms/', blurb: 'The central platform by company size, region and sector, checked against the Stack Overflow survey.' },
  { id: 'tools', n: '03', label: 'Tools and trends', short: 'Tools', to: '/stacks/tools/', blurb: 'The tools in each layer, the typical stack at each size, and how hiring, downloads and developer use have moved.' },
  { id: 'ideas', n: '04', label: 'What gets talked about', short: 'Talk', to: '/stacks/ideas/', blurb: 'Ideas rising and fading in conference talks, which tools each host talks about, and talk against use.' },
  { id: 'change', n: '05', label: 'Why teams change', short: 'Change', to: '/stacks/change/', blurb: 'Recorded migrations, the moves speakers describe, why they say they moved and what users ask for.' },
  { id: 'method', n: '06', label: 'Sources and method', short: 'Method', to: '/stacks/method/', blurb: 'What counts as evidence, the job-ad check, who hosts the talks and how recent the sources are.' },
]

// Which page holds each chart, so finding links and old single-page anchors land in the right place.
const PANEL_PAGE: Record<string, StacksView> = {
  'c-size': 'platforms', 's-so-size': 'platforms', 'c-region': 'platforms', 'c-sector': 'platforms',
  'c-layers': 'tools', 'c-typical': 'tools', 'c-tools-size': 'tools', 's-hn': 'tools', 's-so-de': 'tools',
  's-pypi': 'tools', 's-surveys': 'tools', 'c-pairs': 'tools', 's-roles': 'tools', 's-admired': 'tools', 's-hn-move': 'tools', 's-country': 'platforms', 'i-reddit': 'ideas', 't-pain-years': 'change', 'c-asks': 'change', 'i-terms': 'ideas', 'i-hosts': 'ideas', 'i-outside': 'ideas',
  'c-moves': 'change', 's-moves': 'change', 't-moves': 'change', 't-problems': 'change', 'c-reasons': 'change', 'c-github': 'change',
  's-jobs': 'method', 't-hosts': 'method', 'c-year': 'method',
  stacks: 'table', charts: 'platforms', checks: 'method', talks: 'change', method: 'method',
}
// Pages that existed briefly before the split by topic.
export const OLD_VIEWS: Record<string, StacksView> = { charts: 'platforms', checks: 'method', talks: 'change' }

export function sectionForHash(hash: string): StacksView | null {
  if (/^#org-/.test(hash)) return 'table'
  return PANEL_PAGE[hash.slice(1)] ?? null
}

export function sectionHref(hash: string, fallback?: StacksView): string {
  const v = sectionForHash(hash) ?? fallback ?? null
  const s = STACKS_SECTIONS.find((x) => x.id === v)
  if (!s) return hash
  const keep = hash && !/^#(stacks|charts|checks|talks|method)$/.test(hash) && hash.replace('#s-moves', '#c-moves')
  return `${s.to}${keep || ''}`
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
        <p className="big" style={{ margin: 0, fontSize: 30, lineHeight: 1.28, letterSpacing: '-0.02em', }}>
          Six sections. <span style={{ color: 'var(--muted-foreground)' }}>Start with the table, or go straight to the evidence behind a finding.</span>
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
