import { useState } from 'react'
import { Legend, OTHER, Panel, SLOT } from './StacksCharts'

type Signals = {
  checked: string
  jobCheck: Array<{ tool: string; kind: string; checked: number; confirmed: number }>
  jobCheckTotals: Record<string, { checked: number; confirmed: number }>
  hn: Record<string, Array<{ year: number; n: number; per1000: number }>>
  hnPostings: Record<string, number>
  soSize: Array<{ tool: string; size: string; pct: number; n: number }>
  soDataEngineers: Array<{ tool: string; year: number; pct: number; n: number }>
  migrations: Array<{ company: string; from: string; to: string; kind: string; status: string; url: string }>
}

type Tip = { x: number; y: number; value: string; label: string } | null

const SO_SIZES: Array<[string, string]> = [
  ['Less than 20 employees', 'Under 20'],
  ['20 to 99 employees', '20 to 99'],
  ['100 to 499 employees', '100 to 499'],
  ['500 to 999 employees', '500 to 999'],
  ['1,000 to 4,999 employees', '1,000 to 4,999'],
  ['5,000 to 9,999 employees', '5,000 to 9,999'],
  ['10,000 or more employees', '10,000 or more'],
]

const HN_ORDER: Array<[string, string]> = [
  ['Hadoop/HDFS', 'Hadoop'],
  ['Spark', 'Spark'],
  ['Kafka', 'Kafka'],
  ['Redshift', 'Redshift'],
  ['Snowflake', 'Snowflake'],
  ['ClickHouse', 'ClickHouse'],
  ['Databricks', 'Databricks'],
  ['BigQuery', 'BigQuery'],
  ['dbt', 'dbt'],
  ['Airflow', 'Airflow'],
  ['Dagster', 'Dagster'],
  ['DuckDB/MotherDuck', 'DuckDB'],
  ['Iceberg', 'Iceberg'],
  ['Fivetran', 'Fivetran'],
  ['Temporal', 'Temporal'],
]

const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : 0)
const day = (iso: string) => { const d = new Date(`${iso}T00:00:00Z`); return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) }
const num = (x: number) => x.toLocaleString('en-GB', { maximumFractionDigits: 1 })

export function StacksSignals({ signals }: { signals: Signals }) {
  const [tip, setTip] = useState<Tip>(null)
  const show = (value: string, label: string) => ({
    onPointerMove: (e: React.PointerEvent) => setTip({ x: e.clientX, y: e.clientY, value, label }),
    onPointerLeave: () => setTip(null),
    onFocus: (e: React.FocusEvent<HTMLElement | SVGElement>) => {
      const b = e.currentTarget.getBoundingClientRect()
      setTip({ x: b.left + b.width / 2, y: b.top, value, label })
    },
    onBlur: () => setTip(null),
    tabIndex: 0,
    'aria-label': `${label}: ${value}`,
  })

  // Job-ad check
  const tools = [...new Set(signals.jobCheck.map((r) => r.tool))].filter(
    (t) => signals.jobCheck.filter((r) => r.tool === t).length === 2,
  )
  const fh = signals.jobCheckTotals['First-hand']
  const vo = signals.jobCheckTotals['Vendor only']

  // Hacker News
  const years = Object.keys(signals.hnPostings).map(Number).sort()
  const hnMax = Math.max(1, ...Object.values(signals.hn).flatMap((xs) => xs.map((x) => x.per1000)))
  const hnCards = HN_ORDER.filter(([k]) => signals.hn[k]?.length).map(([k, label]) => {
    const pts = years.map((y) => signals.hn[k].find((x) => x.year === y) ?? { year: y, n: 0, per1000: 0 })
    return { key: k, label, pts, first: pts[0], last: pts[pts.length - 1] }
  })

  // Stack Overflow by size
  const soTools = ['Databricks', 'Snowflake', 'BigQuery', 'DuckDB', 'ClickHouse']
  const soCell = (tool: string, size: string) => signals.soSize.find((r) => r.tool === tool && r.size === size)
  const soMax = Math.max(1, ...signals.soSize.map((r) => r.pct))
  const soN = SO_SIZES.map(([s]) => signals.soSize.find((r) => r.size === s)?.n ?? 0)

  // Stack Overflow data engineers by year
  const deYears = [...new Set(signals.soDataEngineers.map((r) => r.year))].sort()
  const deTools = ['PostgreSQL', 'Databricks', 'DuckDB', 'Snowflake', 'BigQuery', 'ClickHouse']
  const deCell = (tool: string, year: number) => signals.soDataEngineers.find((r) => r.tool === tool && r.year === year)
  const deMax = Math.max(1, ...signals.soDataEngineers.filter((r) => r.tool !== 'PostgreSQL').map((r) => r.pct))
  const deN = deYears.map((y) => signals.soDataEngineers.find((r) => r.year === y)?.n ?? 0)
  const de = (tool: string, y: number) => deCell(tool, y)?.pct ?? 0

  // Migrations, grouped by route
  const routes = new Map<string, { from: string; to: string; items: Signals['migrations'] }>()
  for (const m of signals.migrations) {
    const k = `${m.from}\u0000${m.to}`
    const r = routes.get(k) ?? { from: m.from, to: m.to, items: [] }
    r.items.push(m)
    routes.set(k, r)
  }
  const allRoutes = [...routes.values()].sort((a, b) => b.items.length - a.items.length || a.from.localeCompare(b.from))
  const routeList = allRoutes.filter((r) => r.items.length > 1)
  const singles = allRoutes.filter((r) => r.items.length === 1)
  const big = ['Snowflake', 'Databricks', 'BigQuery']
  const between = signals.migrations.filter((m) => big.includes(m.from) && big.includes(m.to)).length

  const heat = (share: number, max: number) =>
    share ? `color-mix(in srgb, ${SLOT[0]} ${Math.round(12 + (78 * share) / max)}%, var(--card))` : 'transparent'

  return (
    <section id="checks" className="tile-v" style={{ background: 'var(--background)', padding: 56, display: 'flex', flexDirection: 'column', gap: 40 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="eyebrow">04 · Checked against other sources</span>
        <p className="big" style={{ margin: 0, maxWidth: 940, fontSize: 30, lineHeight: 1.3, letterSpacing: '-0.02em' }}>
          Sources nobody wrote to sell a stack.{' '}
          <span style={{ color: 'var(--muted-foreground)' }}>
            Case studies favour whoever published them, so these charts use companies' own job ads, Hacker News hiring posts and the Stack Overflow developer survey instead.
          </span>
        </p>
      </div>

      <Panel
        id="s-jobs" title="Do a company's own job ads name the same tools?"
        note={`For companies with data job ads on Greenhouse, Ashby or Lever (checked ${day(signals.checked)}), the share of tools named in their sources that also appear in their current ads. Tools that came from the ads themselves are left out. Tools with at least 8 checks in both groups.`}
        summary={`Across all tools, ${pct(fh.confirmed, fh.checked)}% of tools named in first-hand sources (${fh.confirmed} of ${fh.checked}) also appear in the company's current ads, against ${pct(vo.confirmed, vo.checked)}% of tools named only in a supplier's case study (${vo.confirmed} of ${vo.checked}). Managed tools such as Fivetran are rarely named in ads, so a missing tool does not prove it is unused. Still, tools named only by a supplier are far less often in the company's current hiring.`}
      >
        <Legend items={[['First-hand sources', SLOT[0]], ['Supplier case study only', OTHER]]} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tools.map((t) => (
            <div key={t} className="viz-row">
              <div style={{ fontSize: 13, color: 'var(--text-2)' }}>{t}</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {['First-hand', 'Vendor only'].map((kind, i) => {
                  const r = signals.jobCheck.find((x) => x.tool === t && x.kind === kind)!
                  const p = pct(r.confirmed, r.checked)
                  return (
                    <div key={kind} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 6.5rem', alignItems: 'center', gap: 8 }}>
                      <span style={{ height: 12, display: 'block' }}>
                        <span
                          className="viz-mark"
                          {...show(`${r.confirmed} of ${r.checked} (${p}%)`, `${t} · ${kind === 'First-hand' ? 'first-hand sources' : 'case study only'}`)}
                          style={{ display: 'block', height: '100%', width: `${Math.max(1, p)}%`, background: i ? OTHER : SLOT[0], borderRadius: '0 4px 4px 0' }}
                        />
                      </span>
                      <span className="mono" style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
                        {p}% <span style={{ color: 'var(--faint)' }}>of {r.checked}</span>
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        id="s-hn" title={`Tools named in Hacker News hiring posts, ${years[0]} to ${years[years.length - 1]}`}
        note={`Mentions per 1,000 “Who is hiring” posts each year, not counting a vendor's own posts. ${years[years.length - 1]} runs to early December. Startups and US tech firms dominate these posts, and each tool has only tens of mentions a year, so read the direction, not small differences.`}
        summary="Hadoop, Spark and Kafka were the big hiring names in 2018 and have fallen steadily. Snowflake, ClickHouse, dbt, Databricks, DuckDB and Dagster rose in their place. Airflow held roughly level."
      >
        <div className="g5" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>
          {hnCards.map((c) => {
            const W = 160
            const H = 54
            const x = (i: number) => 4 + (i * (W - 8)) / Math.max(1, c.pts.length - 1)
            const y = (v: number) => H - 4 - (v / hnMax) * (H - 10)
            const up = c.last.per1000 >= c.first.per1000
            return (
              <div key={c.key} style={{ background: 'var(--raised)', border: '1px solid var(--border-card)', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-2)' }}>{c.label}</span>
                  <span className="mono" style={{ fontSize: 12, whiteSpace: 'nowrap', color: up ? 'var(--foreground)' : 'var(--muted-foreground)' }}>
                    {num(c.first.per1000)} → {num(c.last.per1000)}
                  </span>
                </div>
                <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label={`${c.label}: ${num(c.first.per1000)} per 1,000 posts in ${c.first.year}, ${num(c.last.per1000)} in ${c.last.year}`}>
                  <line x1={4} x2={W - 4} y1={H - 4} y2={H - 4} stroke="var(--border)" />
                  <polyline points={c.pts.map((p, i) => `${x(i)},${y(p.per1000)}`).join(' ')} fill="none" stroke={up ? SLOT[0] : OTHER} strokeWidth={2} strokeLinejoin="round" />
                  {c.pts.map((p, i) => (
                    <circle key={p.year} cx={x(i)} cy={y(p.per1000)} r={3} fill={up ? SLOT[0] : OTHER} className="viz-mark" {...show(`${num(p.per1000)} per 1,000 posts (${p.n} posts)`, `${c.label} · ${p.year}`)} />
                  ))}
                </svg>
                <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--faint)' }}>
                  <span>{c.first.year}</span>
                  <span>{c.last.year}</span>
                </div>
              </div>
            )
          })}
        </div>
      </Panel>

      <Panel
        id="s-so-size" title="Developers using each platform, by employer size"
        note="Stack Overflow Developer Survey 2025: share of all respondents at each employer size who used the platform in the past year. Developers, not only data teams."
        summary={`Databricks rises with company size, from ${num(soCell('Databricks', SO_SIZES[0][0])?.pct ?? 0)}% at firms under 20 staff to ${num(soCell('Databricks', SO_SIZES[6][0])?.pct ?? 0)}% at 10,000 or more. Snowflake rises too. DuckDB is used about equally at every size, and ClickHouse leans small.`}
      >
        <div style={{ overflowX: 'auto' }}>
          <table className="viz-table viz-heat">
            <thead>
              <tr>
                <th>Platform</th>
                {SO_SIZES.map(([, l]) => (
                  <th key={l}>{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {soTools.map((t) => (
                <tr key={t}>
                  <td>{t}</td>
                  {SO_SIZES.map(([s, l]) => {
                    const c = soCell(t, s)
                    return (
                      <td key={s} className="viz-mark" {...show(`${num(c?.pct ?? 0)}% of ${(c?.n ?? 0).toLocaleString('en-GB')} respondents`, `${t} · ${l} staff`)} style={{ background: heat(c?.pct ?? 0, soMax), color: 'var(--foreground)' }}>
                        {num(c?.pct ?? 0)}%
                      </td>
                    )
                  })}
                </tr>
              ))}
              <tr>
                <td style={{ color: 'var(--faint)' }}>Respondents</td>
                {soN.map((n, i) => (
                  <td key={i} style={{ color: 'var(--faint)' }}>
                    {n.toLocaleString('en-GB')}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        id="s-so-de" title="Data engineers using each tool, by year"
        note={`Stack Overflow Developer Survey, respondents who call themselves data engineers. The group is small (${deN.map((n, i) => `${n.toLocaleString('en-GB')} in ${deYears[i]}`).join(', ')}), so treat the last year with care. PostgreSQL is shown for scale.`}
        summary={`DuckDB grew fastest, from ${num(de('DuckDB', deYears[0]))}% of data engineers in ${deYears[0]} to ${num(de('DuckDB', deYears[deYears.length - 1]))}% in ${deYears[deYears.length - 1]}. Databricks also grew, while BigQuery stayed level.`}
      >
        <div style={{ overflowX: 'auto' }}>
          <table className="viz-table viz-heat">
            <thead>
              <tr>
                <th>Tool</th>
                {deYears.map((y) => (
                  <th key={y}>{y}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {deTools.map((t) => (
                <tr key={t}>
                  <td>{t}</td>
                  {deYears.map((y, i) => {
                    const c = deCell(t, y)
                    return (
                      <td key={y} className="viz-mark" {...show(c ? `${num(c.pct)}% of ${deN[i]} data engineers` : 'Not asked that year', `${t} · ${y}`)} style={{ background: c ? heat(Math.min(c.pct, deMax), deMax) : 'transparent', color: c ? 'var(--foreground)' : 'var(--faint)' }}>
                        {c ? `${num(c.pct)}%` : '·'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        id="s-moves" title="Recorded moves from one platform to another"
        note={`${signals.migrations.length} migrations described in the organisations' own sources or their suppliers' stories, grouped by route, with single moves listed together. Each name links to its source.`}
        summary={`Most moves leave Hadoop, Oracle, Teradata, SQL Server or Redshift. Only ${between} go between Snowflake, Databricks and BigQuery, and they go in every direction.`}
      >
        <div style={{ overflowX: 'auto' }}>
          <table className="viz-table">
            <thead>
              <tr>
                <th>From</th>
                <th>To</th>
                <th>Moves</th>
                <th>Organisations</th>
              </tr>
            </thead>
            <tbody>
              {routeList.map((r) => (
                <tr key={`${r.from}-${r.to}`}>
                  <td>{r.from}</td>
                  <td style={{ color: 'var(--foreground)' }}>{r.to}</td>
                  <td className="mono">{r.items.length}</td>
                  <td style={{ whiteSpace: 'normal', minWidth: 260 }}>
                    {r.items.map((m, i) => (
                      <span key={m.company + i}>
                        {i ? ', ' : ''}
                        {/^https?:\/\//.test(m.url || '') ? (
                          <a href={m.url} target="_blank" rel="noopener">
                            {m.company}
                          </a>
                        ) : (
                          m.company
                        )}
                        {m.status === 'in progress' ? <span style={{ color: 'var(--faint)' }}> (in progress)</span> : null}
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
              {singles.length ? (
                <tr>
                  <td colSpan={2} style={{ whiteSpace: 'normal' }}>
                    One move each
                  </td>
                  <td className="mono">{singles.length}</td>
                  <td style={{ whiteSpace: 'normal', minWidth: 260 }}>
                    {singles.map((r, i) => {
                      const m = r.items[0]
                      return (
                        <span key={m.company + i}>
                          {i ? '; ' : ''}
                          {/^https?:\/\//.test(m.url || '') ? (
                            <a href={m.url} target="_blank" rel="noopener">
                              {m.company}
                            </a>
                          ) : (
                            m.company
                          )}
                          <span style={{ color: 'var(--faint)' }}>
                            {' '}
                            {r.from} → {r.to}
                            {m.status === 'in progress' ? ', in progress' : ''}
                          </span>
                        </span>
                      )
                    })}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Panel>

      {tip ? (
        <div role="tooltip" className="viz-tip" style={{ left: Math.min(tip.x + 14, (typeof window !== 'undefined' ? window.innerWidth : 1440) - 240), top: tip.y + 14 }}>
          <strong>{tip.value}</strong>
          <span>{tip.label}</span>
        </div>
      ) : null}
    </section>
  )
}
