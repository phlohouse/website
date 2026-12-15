import { useState } from 'react'
import { Legend, OTHER, Panel, SLOT } from './StacksCharts'

type Pct = Record<string, number>
export type More = {
  talks: {
    reasons: Array<{ reason: string; n: number }>
    movers: number
    terms: Array<{ series: string; year: number; n: number; pct: Pct }>
    termOrder: string[]
    hosts: Array<{ host: string; n: number; independent: boolean; pct: Pct }>
    toolOrder: string[]
    outside: Array<{ tool: string; n: number; talks: number; excluded: string[] }>
  }
  pypi: Record<string, Array<{ year: number; n: number }>>
  surveys: Array<{ survey: string; publisher: string; year: number; n: number | null; population: string; metric: string; tool: string | null; value: number; url: string }>
  ghThemes: Array<{ project: string; theme: string; issues: number }>
  ghTotals: Record<string, number>
  ghTop: Array<{ project: string; title: string; votes: number; url: string; year: number }>
}

type Tip = { x: number; y: number; value: string; label: string } | null

const num = (x: number) => x.toLocaleString('en-GB', { maximumFractionDigits: 1 })
const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : 0)
const mil = (n: number) => (n >= 1e9 ? `${num(n / 1e9)}bn` : n >= 1e6 ? `${Math.round(n / 1e6).toLocaleString('en-GB')}m` : `${Math.round(n / 1e3).toLocaleString('en-GB')}k`)
const heat = (v: number, max: number) => (v ? `color-mix(in srgb, ${SLOT[0]} ${Math.round(10 + (80 * Math.min(v, max)) / max)}%, var(--card))` : 'transparent')
const gh = (u: string) => (/^https:\/\/github\.com\//.test(u) ? u : '')
const web = (u: string) => (/^https:\/\//.test(u) ? u : '')

const PYPI_LABEL: Record<string, string> = {
  'apache-airflow': 'Airflow', dagster: 'Dagster', prefect: 'Prefect', 'dbt-core': 'dbt', sqlmesh: 'SQLMesh', duckdb: 'DuckDB', polars: 'Polars',
  pyspark: 'PySpark', pyiceberg: 'PyIceberg', deltalake: 'Delta Lake (Python)', 'snowflake-connector-python': 'Snowflake connector',
  'databricks-sql-connector': 'Databricks SQL connector', 'google-cloud-bigquery': 'BigQuery client', 'clickhouse-connect': 'ClickHouse client',
  trino: 'Trino client', dlt: 'dlt', airbyte: 'Airbyte', 'great-expectations': 'Great Expectations', 'confluent-kafka': 'Kafka client', mlflow: 'MLflow',
}

const POP_NOTE = /small|enterprise|startup|large/i

export function StacksMore({ data, only, stackShare }: { data: More; only: string[]; stackShare?: Record<string, number> }) {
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
  const T = data.talks

  // Ideas by year
  const series = (name: string, minN = 0) => T.terms.filter((r) => r.series === name && r.n >= minN)
  const dbt = series('dbt Labs')
  const all = series('All conferences', 250)
  const termCell = (rows: typeof dbt, term: string, y: number) => rows.find((r) => r.year === y)?.pct[term] ?? 0
  const first = dbt[0]
  const last = dbt[dbt.length - 1]
  const peak = (term: string) => dbt.reduce((a, r) => (r.pct[term] > a.pct[term] ? r : a), dbt[0])
  const mesh = dbt.length ? peak('Data mesh') : null
  const dais = series('Databricks', 250)
  const daisLast = dais[dais.length - 1]
  const termTable = (rows: typeof dbt, label: string) => (
    <div style={{ overflowX: 'auto' }}>
      <table className="viz-table viz-heat">
        <thead>
          <tr>
            <th>{label}</th>
            {rows.map((r) => (
              <th key={r.year}>{r.year}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {T.termOrder.map((term) => (
            <tr key={term}>
              <td>{term}</td>
              {rows.map((r) => {
                const v = r.pct[term] ?? 0
                return (
                  <td key={r.year} className="viz-mark" {...show(`${num(v)}% of ${r.n.toLocaleString('en-GB')} talks`, `${term} · ${r.year}`)} style={{ background: heat(v, 70), color: 'var(--foreground)' }}>
                    {Math.round(v)}%
                  </td>
                )
              })}
            </tr>
          ))}
          <tr>
            <td style={{ color: 'var(--faint)' }}>Talks</td>
            {rows.map((r) => (
              <td key={r.year} style={{ color: 'var(--faint)' }}>
                {r.n.toLocaleString('en-GB')}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  )

  // Hosts
  const hostOf = (h: string) => T.hosts.find((x) => x.host === h)
  const indep = T.hosts.filter((h) => h.independent)
  const indepPct = (tool: string) => {
    const n = indep.reduce((a, h) => a + h.n, 0)
    return n ? Math.round(indep.reduce((a, h) => a + (h.pct[tool] * h.n) / 100, 0) * 100 / n) : 0
  }

  // Talked about vs named in stacks
  const out = T.outside.map((o) => ({ ...o, talk: (100 * o.talks) / o.n, stack: stackShare?.[o.tool] ?? 0 })).sort((a, b) => b.talk - a.talk)
  const oMax = Math.max(1, ...out.flatMap((o) => [o.talk, o.stack]))
  const gap = out.filter((o) => o.stack > 0).map((o) => ({ ...o, ratio: o.talk / o.stack })).sort((a, b) => b.ratio - a.ratio)

  // PyPI
  const pkgs = Object.keys(PYPI_LABEL).filter((p) => data.pypi[p]?.length)
  const growth = (p: string, from: number) => {
    const xs = data.pypi[p]
    const a = xs.find((x) => x.year === from)
    const b = xs[xs.length - 1]
    return a && b ? b.n / a.n : null
  }
  const air = data.pypi['apache-airflow'] || []
  const airPeak = air.reduce((a, x) => (x.n > a.n ? x : a), air[0] || { year: 0, n: 0 })
  const airLast = air[air.length - 1]

  // Surveys
  const noOrch = data.surveys.filter((r) => /^no orchestrat/.test(r.metric)).map((r) => r.value)
  const archW = data.surveys.find((r) => r.metric === 'architecture: warehouse')
  const archL = data.surveys.find((r) => r.metric === 'architecture: lakehouse')
  const orchTop = data.surveys.filter((r) => r.metric === 'orchestrator used' && r.tool === 'Airflow')
  const surveySay = [
    orchTop.length ? `Where Airflow is on the list, it is the most-used orchestrator.` : '',
    noOrch.length ? `Between ${num(Math.min(...noOrch))}% and ${num(Math.max(...noOrch))}% of practitioners use no orchestrator at all.` : '',
    archW && archL ? `In ${archW.publisher}'s ${archW.year} survey, warehouses (${num(archW.value)}%) still outnumber lakehouses (${num(archL.value)}%).` : '',
  ].filter(Boolean).join(' ')

  // Reasons
  const rMax = Math.max(1, ...T.reasons.map((r) => r.n))

  // GitHub themes
  const projects = Object.keys(data.ghTotals).sort()
  const themes = [...new Set(data.ghThemes.map((r) => r.theme))]
  const themeShare = (t: string) => {
    const n = data.ghThemes.filter((r) => r.theme === t).reduce((a, r) => a + r.issues, 0)
    const d = projects.reduce((a, p) => a + data.ghTotals[p], 0)
    return (100 * n) / d
  }
  const themesSorted = themes.slice().sort((a, b) => themeShare(b) - themeShare(a))
  const ghCell = (p: string, t: string) => {
    const r = data.ghThemes.find((x) => x.project === p && x.theme === t)
    return r ? (100 * r.issues) / data.ghTotals[p] : 0
  }
  const ghMax = Math.max(1, ...projects.flatMap((p) => themes.map((t) => ghCell(p, t))))
  const ai = themesSorted.indexOf('AI and LLM')

  return (
    <>
      {has('i-terms') && dbt.length ? (
        <Panel
          id="i-terms" title="What talks are about, year by year"
          note={`Share of talks whose transcript uses each idea's words at least once. The first table follows one conference series, dbt Labs' Coalesce and dbt Summit, so the host stays the same from year to year. The second covers every conference in years with at least 250 talks, where the mix of events changes. Word matching: "agent" also catches the odd "user agent".`}
          summary={`${last.pct['AI agents'] >= 50 ? `AI agents went from ${Math.round(first.pct['AI agents'])}% of dbt Labs' talks in ${first.year} to ${Math.round(last.pct['AI agents'])}% in ${last.year}` : ''}${daisLast ? `, and ${Math.round(daisLast.pct['AI agents'])}% of Data + AI Summit talks in ${daisLast.year}` : ''}. The semantic layer rose from ${Math.round(first.pct['Semantic layer'])}% to ${Math.round(last.pct['Semantic layer'])}%. ${mesh ? `Data mesh peaked at ${Math.round(mesh.pct['Data mesh'])}% in ${mesh.year} and is down to ${Math.round(last.pct['Data mesh'])}%; data contracts followed the same curve. ` : ''}Cost comes up in about ${Math.round(last.pct.Cost / 10) * 10}% of talks every year.`}
        >
          {termTable(dbt, "dbt Labs' conferences")}
          {all.length ? termTable(all, 'All conferences') : null}
        </Panel>
      ) : null}

      {has('i-hosts') ? (
        <Panel
          id="i-hosts" title="Which tools each conference talks about"
          note="Share of each host's talks that name the tool at least once. Hosts with at least 30 transcribed talks. Independent events are marked."
          summary={`Each host's own product appears in nearly all of its talks. Rivals are rare: Snowflake comes up in ${hostOf('Databricks')?.pct.Snowflake ?? 0}% of Databricks' Data + AI Summit talks and Databricks in ${hostOf('Snowflake')?.pct.Databricks ?? 0}% of Snowflake's. At independent events the two appear in ${indepPct('Snowflake')}% and ${indepPct('Databricks')}% of talks. dbt Labs' events name Snowflake in ${hostOf('dbt Labs')?.pct.Snowflake ?? 0}% of talks and Databricks in ${hostOf('dbt Labs')?.pct.Databricks ?? 0}%.`}
        >
          <div style={{ overflowX: 'auto' }}>
            <table className="viz-table viz-heat">
              <thead>
                <tr>
                  <th>Host</th>
                  {T.toolOrder.map((t) => (
                    <th key={t}>{t}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {T.hosts.map((h) => (
                  <tr key={h.host}>
                    <td>
                      {h.host}
                      <span style={{ color: 'var(--faint)' }}> · {h.n.toLocaleString('en-GB')}{h.independent ? ' · independent' : ''}</span>
                    </td>
                    {T.toolOrder.map((t) => (
                      <td key={t} className="viz-mark" {...show(`${h.pct[t]}% of ${h.n.toLocaleString('en-GB')} talks`, `${h.host} · ${t}`)} style={{ background: heat(h.pct[t], 60), color: 'var(--foreground)' }}>
                        {h.pct[t]}%
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {has('i-outside') && stackShare ? (
        <Panel
          id="i-outside" title="Talked about versus named in stacks"
          note="For each tool, the share of talks that name it, leaving out talks at events run by its own maker, beside the share of the organisations described in detail whose sources name it."
          summary={`${gap
            .slice(0, 3)
            .map((o) => `${o.tool} (${Math.round(o.talk)}% of talks, ${Math.round(o.stack)}% of stacks)`)
            .join(', ')
            .replace(/, ([^,]*)$/, ' and $1')} get the most talk for how often stacks name them. ${gap
            .slice(-2)
            .map((o) => `${o.tool} (${Math.round(o.talk)}% against ${Math.round(o.stack)}%)`)
            .join(' and ')} get the least.`}
        >
          <Legend items={[['Share of talks, outside its own events', SLOT[0]], ['Share of described stacks', OTHER]]} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {out.map((o) => (
              <div key={o.tool} className="viz-row">
                <div style={{ fontSize: 13, color: 'var(--text-2)' }}>{o.tool}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {[
                    [o.talk, SLOT[0], `${o.talks.toLocaleString('en-GB')} of ${o.n.toLocaleString('en-GB')} talks`, 'talks'],
                    [o.stack, OTHER, `${Math.round(o.stack)}% of described stacks`, 'stacks'],
                  ].map(([v, color, label, k]) => (
                    <div key={k as string} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 4rem', alignItems: 'center', gap: 8 }}>
                      <span style={{ height: 12, display: 'block' }}>
                        <span className="viz-mark" {...show(label as string, `${o.tool} · ${k}`)} style={{ display: 'block', height: '100%', width: `${Math.max(0.5, (100 * (v as number)) / oMax)}%`, background: color as string, borderRadius: '0 4px 4px 0' }} />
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

      {has('s-pypi') && pkgs.length ? (
        <Panel
          id="s-pypi" title="Python package downloads, year to November"
          note="Downloads from PyPI in the twelve months to each November, for the Python package behind each tool. Each card has its own scale. Downloads count installs by CI systems and containers as well as people, so read the direction, not the size."
          summary={`Most packages grew several times over since 2024. Airflow is the exception: its downloads peaked at ${mil(airPeak.n)} in the year to November ${airPeak.year} and were ${mil(airLast?.n ?? 0)} by ${airLast?.year}, ${Math.round(100 - (100 * (airLast?.n ?? 0)) / (airPeak.n || 1))}% lower, though still more than Dagster (${mil(data.pypi.dagster?.at(-1)?.n ?? 0)}) and Prefect (${mil(data.pypi.prefect?.at(-1)?.n ?? 0)}) together. PyIceberg grew ${num(growth('pyiceberg', 2024) ?? 0)} times and DuckDB ${num(growth('duckdb', 2024) ?? 0)} times in two years.`}
        >
          <div className="g5" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8 }}>
            {pkgs.map((p) => {
              const xs = data.pypi[p]
              const W = 160
              const H = 54
              const mx = Math.max(...xs.map((x) => x.n))
              const yrs = [2020, 2021, 2022, 2023, 2024, 2025, 2026]
              const x = (yr: number) => 4 + ((yr - yrs[0]) * (W - 8)) / (yrs.length - 1)
              const y = (v: number) => H - 4 - (v / mx) * (H - 10)
              const g = growth(p, 2024)
              const up = (g ?? 1) >= 1
              return (
                <div key={p} style={{ background: 'var(--raised)', border: '1px solid var(--border-card)', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '2px 6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, color: 'var(--text-2)' }}>{PYPI_LABEL[p]}</span>
                    <span className="mono" style={{ fontSize: 12, whiteSpace: 'nowrap', color: up ? 'var(--foreground)' : 'var(--muted-foreground)' }}>
                      {mil(xs[xs.length - 1].n)}
                      {g ? ` · ${g >= 1 ? '×' + num(g) : '−' + Math.round(100 - 100 * g) + '%'}` : ''}
                    </span>
                  </div>
                  <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label={`${PYPI_LABEL[p]}: ${xs.map((d) => `${d.year} ${mil(d.n)}`).join(', ')}`}>
                    <line x1={4} x2={W - 4} y1={H - 4} y2={H - 4} stroke="var(--border)" />
                    <polyline points={xs.map((d) => `${x(d.year)},${y(d.n)}`).join(' ')} fill="none" stroke={up ? SLOT[0] : OTHER} strokeWidth={2} strokeLinejoin="round" />
                    {xs.map((d) => (
                      <circle key={d.year} cx={x(d.year)} cy={y(d.n)} r={3} fill={up ? SLOT[0] : OTHER} className="viz-mark" {...show(`${mil(d.n)} downloads`, `${PYPI_LABEL[p]} · year to Nov ${d.year}`)} />
                    ))}
                  </svg>
                  <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--faint)' }}>
                    <span>2020</span>
                    <span>2026</span>
                  </div>
                </div>
              )
            })}
          </div>
          <p className="mono" style={{ margin: 0, fontSize: 11.5, color: 'var(--faint)' }}>The figure after the total is the change over the two years since November 2024.</p>
        </Panel>
      ) : null}

      {has('s-surveys') && data.surveys.length ? (
        <Panel
          id="s-surveys" title="What other surveys report"
          note="Published figures from practitioner surveys about platforms, orchestration and architecture. Each survey asks a different group, so compare within a survey, not across them. Each row links to its source."
          summary={surveySay}
        >
          <div style={{ overflowX: 'auto' }}>
            <table className="viz-table">
              <thead>
                <tr>
                  <th>Survey</th>
                  <th>Question</th>
                  <th>Answer</th>
                  <th style={{ textAlign: 'right' }}>Share</th>
                </tr>
              </thead>
              <tbody>
                {data.surveys.map((r, i) => {
                  const prev = data.surveys[i - 1]
                  const same = prev && prev.survey === r.survey && prev.year === r.year
                  return (
                    <tr key={i}>
                      <td style={{ whiteSpace: 'normal', minWidth: 220 }}>
                        {same ? null : (
                          <>
                            {web(r.url) ? (
                              <a href={r.url} target="_blank" rel="noopener">
                                {r.survey} {r.year}
                              </a>
                            ) : (
                              `${r.survey} ${r.year}`
                            )}
                            <div style={{ fontSize: 11.5, color: 'var(--faint)' }}>
                              {r.publisher}
                              {r.n ? ` · ${r.n.toLocaleString('en-GB')} respondents` : ''}
                            </div>
                          </>
                        )}
                      </td>
                      <td style={{ whiteSpace: 'normal' }}>{r.metric.replace(/^./, (c) => c.toUpperCase())}{POP_NOTE.test(r.population) ? ` (${r.population})` : ''}</td>
                      <td>{r.tool ?? '—'}</td>
                      <td className="mono" style={{ textAlign: 'right' }}>
                        {num(r.value)}%
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      ) : null}

      {has('c-reasons') && T.reasons.length ? (
        <Panel
          id="c-reasons" title="Why speakers say they moved"
          note={`The reasons given around the moves on this page, for the ${T.movers} user organisations whose speakers describe one. A move can give several reasons. Found by matching words near the move, such as "maintain" or "cheaper".`}
          summary={`${T.reasons[0].reason} is the reason given most (${T.reasons[0].n} organisations), ahead of ${T.reasons
            .slice(1, 3)
            .map((r) => `${r.reason.toLowerCase()} (${r.n})`)
            .join(' and ')}.`}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {T.reasons.map((r) => (
              <div key={r.reason} className="viz-row">
                <div style={{ fontSize: 13, color: 'var(--text-2)' }}>{r.reason}</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 6.5rem', alignItems: 'center', gap: 8 }}>
                  <span style={{ height: 14, display: 'block' }}>
                    <span className="viz-mark" {...show(`${r.n} of ${T.movers} organisations`, r.reason)} style={{ display: 'block', height: '100%', width: `${(100 * r.n) / rMax}%`, background: SLOT[0], borderRadius: '0 4px 4px 0' }} />
                  </span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
                    {r.n} <span style={{ color: 'var(--faint)' }}>of {T.movers}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {has('c-github') && projects.length ? (
        <Panel
          id="c-github" title="What users of open-source pipeline tools ask for"
          note={`Feature requests on GitHub for ${projects.length} open-source orchestration, ingestion and transformation projects, by theme: the share of each project's requests that touch the theme. A request can touch several themes. Themes come from matching words in the title and text.`}
          summary={`Across the projects, requests most often concern ${themesSorted
            .slice(0, 3)
            .join(', ')
            .replace(/, ([^,]*)$/, ' and $1')}. ${ai >= 0 ? `AI and LLM features rank ${ai + 1} of ${themesSorted.length}.` : ''} The two most-voted open requests per project are below.`}
        >
          <div style={{ overflowX: 'auto' }}>
            <table className="viz-table viz-heat">
              <thead>
                <tr>
                  <th>Theme</th>
                  {projects.map((p) => (
                    <th key={p}>{p}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {themesSorted.map((t) => (
                  <tr key={t}>
                    <td>{t.replace(/^./, (c) => c.toUpperCase())}</td>
                    {projects.map((p) => {
                      const v = ghCell(p, t)
                      return (
                        <td key={p} className="viz-mark" {...show(`${Math.round(v)}% of ${data.ghTotals[p].toLocaleString('en-GB')} requests`, `${p} · ${t}`)} style={{ background: heat(v, ghMax), color: 'var(--foreground)' }}>
                          {Math.round(v)}%
                        </td>
                      )
                    })}
                  </tr>
                ))}
                <tr>
                  <td style={{ color: 'var(--faint)' }}>Requests</td>
                  {projects.map((p) => (
                    <td key={p} style={{ color: 'var(--faint)' }}>
                      {data.ghTotals[p].toLocaleString('en-GB')}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13, color: 'var(--text-2)' }}>
            {data.ghTop.map((r) => (
              <li key={r.url}>
                {gh(r.url) ? (
                  <a href={r.url} target="_blank" rel="noopener">
                    {r.title}
                  </a>
                ) : (
                  r.title
                )}
                <span style={{ color: 'var(--faint)' }}>
                  {' '}
                  · {r.project}, {r.year} · {r.votes} votes
                </span>
              </li>
            ))}
          </ol>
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

