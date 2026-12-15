import { useState } from 'react'
import { Legend, OTHER, Panel, SLOT } from './StacksCharts'

type Pair = { a: string; b: string; both: number; na: number; nb: number; lift: number }
export type Deep = {
  firstHand: number
  pairs: Pair[]
  apart: Pair[]
  roleN: Record<string, number>
  roleAi: Record<string, number>
  roleTools: Array<{ role: string; tool: string; ads: number }>
  soYear: number
  admired: Array<{ tool: string; used: number; want: number; admired: number; n: number }>
  country: Array<{ country: string; tool: string; pct: number; n: number }>
  hn: Array<{ tool: string; y23: number | null; y26: number | null; y19: number | null }>
  reddit: Array<{ tool: string; year: number; threads: number; pct: number }>
  redditPosts: Record<string, number>
  redditTo: string
  pain: Array<{ category: string; year: number; talks: number; of: number; pct: number }>
  asks: Array<{ tool: string; requests: number; projects: number; votes: number }>
}

type Tip = { x: number; y: number; value: string; label: string } | null

const num = (x: number) => x.toLocaleString('en-GB', { maximumFractionDigits: 1 })
const heat = (v: number, max: number) => (v ? `color-mix(in srgb, ${SLOT[0]} ${Math.round(10 + (80 * Math.min(v, max)) / max)}%, var(--card))` : 'transparent')
const list = (xs: string[]) => xs.join(', ').replace(/, ([^,]*)$/, ' and $1')
const ROLES: Array<[string, string]> = [
  ['data engineering', 'Data engineering'],
  ['analytics engineering', 'Analytics engineering'],
  ['analytics and BI', 'Analytics and BI'],
  ['data science and ML', 'Data science and ML'],
]
const COUNTRY: Record<string, string> = { 'United States of America': 'United States', 'United Kingdom of Great Britain and Northern Ireland': 'United Kingdom' }
const PAIN: Record<string, string> = { 'maintenance and ops burden': 'Upkeep and operations', 'tool sprawl and silos': 'Tool sprawl and silos', 'governance and access': 'Governance and access', 'complexity and onboarding': 'Complexity and onboarding' }
const cap = (s: string) => PAIN[s] ?? s.replace(/^./, (c) => c.toUpperCase())

// Derived figures, shared with the findings on the overview.
export function deepFacts(d: Deep) {
  const role = (r: string) => d.roleTools.filter((x) => x.role === r).sort((a, b) => b.ads - a.ads)
  const de = role('data engineering')
  const share = (r: string, n: number) => (100 * n) / (d.roleN[r] || 1)
  const hn = d.hn
    .filter((h) => h.y23 && h.y26 && Math.max(h.y23, h.y26) >= 2)
    .map((h) => ({ ...h, x: (h.y26 as number) / (h.y23 as number) }))
    .sort((a, b) => b.x - a.x)
  const years = Object.keys(d.redditPosts).map(Number).sort()
  const last = years[years.length - 1]
  const prev = years[years.length - 2]
  const red = (tool: string, y: number) => d.reddit.find((r) => r.tool === tool && r.year === y)?.pct ?? 0
  const pain = (c: string, y: number) => d.pain.find((p) => p.category === c && p.year === y)
  const ctry = (c: string, t: string) => d.country.find((x) => x.country === c && x.tool === t)?.pct ?? 0
  return { role, de, share, hn, years, last, prev, red, pain, ctry }
}

export function StacksDeep({ data, only }: { data: Deep; only: string[] }) {
  const has = (id: string) => only.includes(id)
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
  const F = deepFacts(data)
  const N = data.firstHand
  const expected = (p: Pair) => (p.na * p.nb) / N

  // Job ads by role
  const roleTools = [...new Set(ROLES.flatMap(([r]) => F.role(r).slice(0, 7).map((x) => x.tool)))]
  const roleCell = (r: string, t: string) => F.share(r, data.roleTools.find((x) => x.role === r && x.tool === t)?.ads ?? 0)
  roleTools.sort((a, b) => roleCell('data engineering', b) - roleCell('data engineering', a))

  // Developers' verdict
  const adm = data.admired.slice().sort((a, b) => b.admired - a.admired)
  const aMax = Math.max(1, ...adm.flatMap((a) => [a.admired, a.used]))
  const admOf = (t: string) => adm.find((a) => a.tool === t)

  // Countries
  const tools = ['Snowflake', 'Databricks', 'BigQuery', 'Redshift', 'DuckDB', 'ClickHouse']
  const countries = [...new Set(data.country.map((c) => c.country))].sort((a, b) => (data.country.find((x) => x.country === b)?.n ?? 0) - (data.country.find((x) => x.country === a)?.n ?? 0))
  const bqTop = countries.every((c) => F.ctry(c, 'BigQuery') >= Math.max(F.ctry(c, 'Snowflake'), F.ctry(c, 'Databricks'), F.ctry(c, 'Redshift')))
  const cloudSum = (c: string) => F.ctry(c, 'Snowflake') + F.ctry(c, 'Databricks')
  const duckOver = countries.filter((c) => F.ctry(c, 'DuckDB') > Math.max(F.ctry(c, 'Snowflake'), F.ctry(c, 'Databricks')))

  // Reddit
  const rTools = [...new Set(data.reddit.map((r) => r.tool))].sort((a, b) => F.red(b, F.prev) - F.red(a, F.prev))
  const rMax = Math.max(1, ...data.reddit.map((r) => r.pct))
  const lead = (y: number) => rTools.slice().sort((a, b) => F.red(b, y) - F.red(a, y))[0]

  // Complaints by year
  const pYears = [...new Set(data.pain.map((p) => p.year))].sort()
  const pFirst = pYears[0]
  const pLast = pYears[pYears.length - 1]
  const cats = [...new Set(data.pain.map((p) => p.category))].sort((a, b) => (F.pain(b, pYears[1] ?? pLast)?.pct ?? 0) - (F.pain(a, pYears[1] ?? pLast)?.pct ?? 0))
  const rise = cats
    .map((c) => ({ c, d: (F.pain(c, pLast)?.pct ?? 0) - (F.pain(c, pFirst)?.pct ?? 0) }))
    .sort((a, b) => b.d - a.d)

  // Integration asks
  const kMax = Math.max(1, ...data.asks.map((a) => a.requests))

  const hnFall = F.hn.filter((h) => h.x < 0.8).reverse()

  return (
    <>
      {has('c-pairs') && data.pairs.length ? (
        <Panel
          id="c-pairs" title="Tools that travel together"
          note={`Pairs of tools named by the same organisation, counting only the ${N} organisations described by their own staff, since one supplier's case study tends to name only that supplier's products. "Times chance" compares how many organisations name both with how many would if tools were picked independently. Pairs named together by at least 8 organisations.`}
          summary={`Stacks come in families. ${list(data.pairs.slice(0, 3).map((p) => `${p.a} and ${p.b} (${num(p.lift)} times chance)`))} lead. Some pairs almost never meet: ${list(data.apart.slice(0, 3).map((p) => `${p.a} with ${p.b} (${p.both} organisations, against ${Math.round(expected(p))} by chance)`))}.`}
        >
          <div className="g2" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 24 }}>
            {[
              ['Named together most often', data.pairs, SLOT[0]],
              ['Rarely named together', data.apart, OTHER],
            ].map(([label, rows, color]) => (
              <div key={label as string} style={{ overflowX: 'auto' }}>
                <table className="viz-table">
                  <thead>
                    <tr>
                      <th>{label as string}</th>
                      <th>Both</th>
                      <th>By chance</th>
                      <th>Times chance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(rows as Pair[]).map((p) => (
                      <tr key={p.a + p.b}>
                        <td style={{ whiteSpace: 'normal' }}>
                          {p.a} <span style={{ color: 'var(--faint)' }}>+</span> {p.b}
                        </td>
                        <td className="viz-mark" {...show(`${p.both} organisations`, `${p.a} (${p.na}) + ${p.b} (${p.nb})`)}>
                          {p.both}
                        </td>
                        <td style={{ color: 'var(--muted-foreground)' }}>{num(expected(p))}</td>
                        <td>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ display: 'inline-block', height: 10, width: Math.max(3, Math.min(80, p.lift * 10)), background: color as string, borderRadius: '0 4px 4px 0' }} />
                            ×{num(p.lift)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {has('s-roles') && roleTools.length ? (
        <Panel
          id="s-roles" title="What job ads ask for, by role"
          note="Share of each role's current job ads, on Greenhouse, Ashby and Lever, that name the tool. Ads from data tool vendors and consultancies are left out of the tool counts. The last row is the share of all of the role's ads that mention LLMs, generative AI, AI agents or RAG."
          summary={`Data engineering ads ask for ${list(F.de.slice(0, 3).map((x) => `${x.tool} (${Math.round(F.share('data engineering', x.ads))}%)`))} most. Analytics ads ask for BI tools first, ${F.role('analytics and BI')[0]?.tool} in ${Math.round(F.share('analytics and BI', F.role('analytics and BI')[0]?.ads ?? 0))}%. AI terms appear in ${Math.round(data.roleAi['data engineering'] ?? 0)}% of data engineering ads and ${Math.round(data.roleAi['data science and ML'] ?? 0)}% of data science ads.`}
        >
          <div style={{ overflowX: 'auto' }}>
            <table className="viz-table viz-heat">
              <thead>
                <tr>
                  <th>Tool</th>
                  {ROLES.map(([r, l]) => (
                    <th key={r}>{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roleTools.map((t) => (
                  <tr key={t}>
                    <td>{t}</td>
                    {ROLES.map(([r, l]) => {
                      const v = roleCell(r, t)
                      return (
                        <td key={r} className="viz-mark" {...show(`${num(v)}% of ${(data.roleN[r] ?? 0).toLocaleString('en-GB')} ads`, `${l} · ${t}`)} style={{ background: heat(v, 50), color: 'var(--foreground)' }}>
                          {Math.round(v)}%
                        </td>
                      )
                    })}
                  </tr>
                ))}
                <tr>
                  <td>AI terms</td>
                  {ROLES.map(([r]) => (
                    <td key={r} style={{ background: heat(data.roleAi[r] ?? 0, 70), color: 'var(--foreground)' }}>
                      {Math.round(data.roleAi[r] ?? 0)}%
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ color: 'var(--faint)' }}>Ads</td>
                  {ROLES.map(([r]) => (
                    <td key={r} style={{ color: 'var(--faint)' }}>
                      {(data.roleN[r] ?? 0).toLocaleString('en-GB')}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {has('s-admired') && adm.length ? (
        <Panel
          id="s-admired" title="What developers think of the databases they use"
          note={`Stack Overflow developer survey ${data.soYear}, all respondents. Used: share who worked with the database in the past year. Admired: share of its users who want to keep using it. Databases with at least 200 users in the survey.`}
          summary={(() => {
            const d = admOf('DuckDB')
            const c = admOf('ClickHouse')
            const s = admOf('Snowflake')
            const b = admOf('Databricks')
            return `Postgres is the most admired by far. ${d && c ? `Among analytical databases, DuckDB (${Math.round(d.admired)}%) and ClickHouse (${Math.round(c.admired)}%) are admired more than ` : ''}${s && b ? `Snowflake (${Math.round(s.admired)}%) and Databricks (${Math.round(b.admired)}%).` : ''}`
          })()}
        >
          <Legend items={[['Admired by its users', SLOT[0]], ['Used by all respondents', OTHER]]} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {adm.map((a) => (
              <div key={a.tool} className="viz-row">
                <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
                  {a.tool}
                  <span style={{ color: 'var(--faint)' }}> · {a.n.toLocaleString('en-GB')} users</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {[
                    [a.admired, SLOT[0], 'admired'],
                    [a.used, OTHER, 'used'],
                  ].map(([v, color, k]) => (
                    <div key={k as string} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 4rem', alignItems: 'center', gap: 8 }}>
                      <span style={{ height: 12, display: 'block' }}>
                        <span className="viz-mark" {...show(`${num(v as number)}%`, `${a.tool} · ${k}`)} style={{ display: 'block', height: '100%', width: `${Math.max(0.5, (100 * (v as number)) / aMax)}%`, background: color as string, borderRadius: '0 4px 4px 0' }} />
                      </span>
                      <span className="mono" style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
                        {Math.round(v as number)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {has('s-country') && countries.length ? (
        <Panel
          id="s-country" title="Analytical databases by country"
          note={`Stack Overflow developer survey ${data.soYear}: share of respondents in each country who used the database in the past year. All developers, not only data engineers, so the shares are small; compare across a row. Countries with at least 400 respondents who answered the question.`}
          summary={`${list(countries.slice().sort((a, b) => cloudSum(b) - cloudSum(a)).slice(0, 2).map((c) => COUNTRY[c] ?? c))} use Snowflake and Databricks most. ${duckOver.length ? `In ${list(duckOver.map((c) => COUNTRY[c] ?? c))}, more developers use DuckDB than either of them.` : ''}${bqTop ? ' BigQuery is the most used of the cloud warehouses in every country here.' : ''}`}
        >
          <div style={{ overflowX: 'auto' }}>
            <table className="viz-table viz-heat">
              <thead>
                <tr>
                  <th>Country</th>
                  {tools.map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {countries.map((c) => {
                  const n = data.country.find((x) => x.country === c)?.n ?? 0
                  return (
                    <tr key={c}>
                      <td>
                        {COUNTRY[c] ?? c}
                        <span style={{ color: 'var(--faint)' }}> · {n.toLocaleString('en-GB')}</span>
                      </td>
                      {tools.map((t) => {
                        const v = F.ctry(c, t)
                        return (
                          <td key={t} className="viz-mark" {...show(`${num(v)}% of ${n.toLocaleString('en-GB')} respondents`, `${COUNTRY[c] ?? c} · ${t}`)} style={{ background: heat(v, 10), color: 'var(--foreground)' }}>
                            {num(v)}%
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {has('s-hn-move') && F.hn.length ? (
        <Panel
          id="s-hn-move" title="Risers and fallers in hiring posts since 2023"
          note="Hacker News 'Who is hiring?' posts naming each tool, per 1,000 posts, in 2023 and in 2026 (to date). Tools named in at least 2 per 1,000 posts in either year. 2019 is shown for the longer view."
          summary={`${list(F.hn.slice(0, 4).map((h) => `${h.tool} (×${num(h.x)})`))} grew fastest. ${hnFall.length ? `${list(hnFall.slice(0, 4).map((h) => `${h.tool} (${Math.round(100 - 100 * h.x)}% down)`))} fell.` : ''}`}
        >
          <div style={{ overflowX: 'auto' }}>
            <table className="viz-table">
              <thead>
                <tr>
                  <th>Tool</th>
                  <th>2019</th>
                  <th>2023</th>
                  <th>2026</th>
                  <th>Change since 2023</th>
                </tr>
              </thead>
              <tbody>
                {F.hn.map((h) => (
                  <tr key={h.tool}>
                    <td>{h.tool}</td>
                    <td style={{ color: 'var(--muted-foreground)' }}>{h.y19 == null ? '–' : num(h.y19)}</td>
                    <td>{num(h.y23 as number)}</td>
                    <td>{num(h.y26 as number)}</td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <span className="viz-mark" {...show(`${num(h.y23 as number)} → ${num(h.y26 as number)} per 1,000 posts`, h.tool)} style={{ display: 'inline-block', height: 10, width: Math.max(3, Math.min(120, Math.abs(Math.log2(h.x)) * 32)), background: h.x >= 1 ? SLOT[0] : OTHER, borderRadius: '0 4px 4px 0' }} />
                        {h.x >= 1 ? `×${num(h.x)}` : `−${Math.round(100 - 100 * h.x)}%`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {has('i-reddit') && rTools.length ? (
        <Panel
          id="i-reddit" title="What r/dataengineering talks about"
          note={`Share of the subreddit's threads each year that name the tool, from ${Object.values(data.redditPosts).reduce((a, b) => a + b, 0).toLocaleString('en-GB')} threads collected since 2022. ${F.last} runs to ${new Date(data.redditTo).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}. The collection is a sample of threads, not every post, so compare tools within a year.`}
          summary={`${lead(F.last)} was the most discussed tool in ${F.last}, ahead of ${list(rTools.slice().sort((a, b) => F.red(b, F.last) - F.red(a, F.last)).slice(1, 3))}. Redshift fell from ${num(F.red('Redshift', F.years[0]))}% of threads in ${F.years[0]} to ${num(F.red('Redshift', F.last))}%, while DuckDB rose from ${num(F.red('DuckDB/MotherDuck', F.prev))}% to ${num(F.red('DuckDB/MotherDuck', F.last))}% in the last year.`}
        >
          <div style={{ overflowX: 'auto' }}>
            <table className="viz-table viz-heat">
              <thead>
                <tr>
                  <th>Tool</th>
                  {F.years.map((y) => (
                    <th key={y}>{y}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rTools.map((t) => (
                  <tr key={t}>
                    <td>{t}</td>
                    {F.years.map((y) => {
                      const r = data.reddit.find((x) => x.tool === t && x.year === y)
                      const v = r?.pct ?? 0
                      return (
                        <td key={y} className="viz-mark" {...show(`${r?.threads ?? 0} of ${(data.redditPosts[y] ?? 0).toLocaleString('en-GB')} threads`, `${t} · ${y}`)} style={{ background: heat(v, rMax), color: 'var(--foreground)' }}>
                          {num(v)}%
                        </td>
                      )
                    })}
                  </tr>
                ))}
                <tr>
                  <td style={{ color: 'var(--faint)' }}>Threads</td>
                  {F.years.map((y) => (
                    <td key={y} style={{ color: 'var(--faint)' }}>
                      {(data.redditPosts[y] ?? 0).toLocaleString('en-GB')}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {has('t-pain-years') && cats.length ? (
        <Panel
          id="t-pain-years" title="Problems raised on stage, by year"
          note="Share of talks by speakers from user organisations (not suppliers) that raise each problem, matched on keywords in the transcript. Years with at least 50 such talks. A talk can raise several problems."
          summary={`${list(rise.slice(0, 2).map((r, i) => `${i ? cap(r.c).toLowerCase() : cap(r.c)} (${num(F.pain(r.c, pFirst)?.pct ?? 0)}% to ${num(F.pain(r.c, pLast)?.pct ?? 0)}%)`))} rose most from ${pFirst} to ${pLast}. ${list(rise.slice(-2).reverse().map((r) => cap(r.c).toLowerCase()))} came up less. Cost and scaling stay near the top every year.`}
        >
          <div style={{ overflowX: 'auto' }}>
            <table className="viz-table viz-heat">
              <thead>
                <tr>
                  <th>Problem</th>
                  {pYears.map((y) => (
                    <th key={y}>{y}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cats.map((c) => (
                  <tr key={c}>
                    <td>{cap(c)}</td>
                    {pYears.map((y) => {
                      const p = F.pain(c, y)
                      return (
                        <td key={y} className="viz-mark" {...show(`${p?.talks ?? 0} of ${p?.of ?? 0} talks`, `${cap(c)} · ${y}`)} style={{ background: heat(p?.pct ?? 0, 35), color: 'var(--foreground)' }}>
                          {Math.round(p?.pct ?? 0)}%
                        </td>
                      )
                    })}
                  </tr>
                ))}
                <tr>
                  <td style={{ color: 'var(--faint)' }}>Talks</td>
                  {pYears.map((y) => (
                    <td key={y} style={{ color: 'var(--faint)' }}>
                      {data.pain.find((p) => p.year === y)?.of ?? 0}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {has('c-asks') && data.asks.length ? (
        <Panel
          id="c-asks" title="What open-source pipeline tools are asked to work with"
          note="GitHub issues in 9 open-source orchestration, ingestion and transformation projects that ask for an integration with the tool, counted across all projects. The bar's label gives how many of the projects have such requests."
          summary={`${data.asks[0].tool} is the most requested integration, in ${data.asks[0].requests} issues across ${data.asks[0].projects} projects, then ${list(data.asks.slice(1, 3).map((a) => a.tool))}.`}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {data.asks.map((a) => (
              <div key={a.tool} className="viz-row">
                <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
                  {a.tool}
                  <span style={{ color: 'var(--faint)' }}> · {a.projects} projects</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 4rem', alignItems: 'center', gap: 8 }}>
                  <span style={{ height: 14, display: 'block' }}>
                    <span className="viz-mark" {...show(`${a.requests} issues, ${a.votes} votes`, a.tool)} style={{ display: 'block', height: '100%', width: `${(100 * a.requests) / kMax}%`, background: SLOT[0], borderRadius: '0 4px 4px 0' }} />
                  </span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
                    {a.requests}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {tip ? (
        <div role="tooltip" className="viz-tip" style={{ left: Math.min(tip.x + 14, (typeof window !== 'undefined' ? window.innerWidth : 1440) - 240), top: tip.y + 14 }}>
          <strong>{tip.value}</strong>
          <span>{tip.label}</span>
        </div>
      ) : null}
    </>
  )
}
