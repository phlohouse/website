import { Fragment, useMemo, useState, type ReactNode } from 'react'

type Row = {
  name: string
  platform: string
  size?: string
  tools?: string
  evidence: string
  year?: number | string
}

// Categorical slots in validated order. site.css has the steps for light and dark; adjacent colour-blind and normal-vision checks pass on each card colour.
export const SLOT = ['var(--viz-1)', 'var(--viz-2)', 'var(--viz-3)', 'var(--viz-4)', 'var(--viz-5)', 'var(--viz-6)']
export const OTHER = 'var(--viz-other)'

const PLATFORMS: Array<[string, string]> = [
  ['Snowflake', 'Snowflake'],
  ['Databricks', 'Databricks'],
  ['Google Cloud / BigQuery', 'BigQuery'],
  ['Several platforms', 'Several'],
  ['Self-built open lake', 'Own open lake'],
  ['AWS-native lake', 'AWS-native'],
]

const SIZES: Array<[string, string]> = [
  ['Small (under 500)', 'Under 500 staff'],
  ['Mid-size (500 to 4,999)', '500 to 4,999'],
  ['Large (5,000 to 19,999)', '5,000 to 19,999'],
  ['Enterprise (20,000+)', '20,000 or more'],
]

const ALIAS: Record<string, string> = {
  'trino/presto/starburst': 'Trino',
  trino: 'Trino',
  presto: 'Trino',
  'delta lake': 'Delta Lake',
  delta: 'Delta Lake',
  'duckdb/motherduck': 'DuckDB',
  duckdb: 'DuckDB',
}

const LAYERS: Array<[string, string[]]> = [
  ['Ingestion', ['Fivetran', 'Kafka', 'Segment', 'Airbyte', 'dlt', 'Stitch']],
  ['Transform and compute', ['Spark', 'dbt', 'Flink', 'Dataform']],
  ['Orchestration', ['Airflow', 'Dagster', 'Prefect', 'Argo', 'Flyte']],
  ['Table format', ['Delta Lake', 'Iceberg', 'Hudi', 'Paimon']],
  ['Query engine', ['Trino', 'ClickHouse', 'Athena', 'DuckDB', 'StarRocks', 'Druid']],
  ['Catalogue and governance', ['Unity Catalog', 'Atlan', 'DataHub', 'Glue', 'Collibra', 'Nessie']],
  ['BI', ['Looker', 'Tableau', 'Power BI', 'Metabase', 'Superset', 'Hex']],
  ['Reverse ETL', ['Hightouch', 'Census']],
]

const HEAT_TOOLS = ['Fivetran', 'Airbyte', 'Kafka', 'dbt', 'Spark', 'Airflow', 'Dagster', 'Iceberg', 'Delta Lake', 'Looker', 'Tableau', 'Power BI', 'Hightouch']

const EVIDENCE = ['First-hand', 'Vendor', 'Job ad', 'Press', 'Social post']

function toolSet(row: Row): Set<string> {
  const out = new Set<string>()
  for (const raw of String(row.tools || '').split('|')) {
    const t = raw.trim()
    if (!t) continue
    const key = t.toLowerCase()
    out.add(ALIAS[key] ?? canonical(key))
  }
  return out
}

const CANON = new Map<string, string>()
for (const [, tools] of LAYERS) for (const t of tools) CANON.set(t.toLowerCase(), t)
for (const t of HEAT_TOOLS) CANON.set(t.toLowerCase(), t)
function canonical(key: string) {
  return CANON.get(key) ?? key
}

const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : 0)

type Tip = { x: number; y: number; value: string; label: string; color?: string } | null

export function StacksCharts({ rows, only }: { rows: Row[]; only?: string[] }) {
  const has = (id: string) => !only || only.includes(id)
  const [tip, setTip] = useState<Tip>(null)
  const data = useMemo(() => summarise(rows), [rows])
  if (!rows.length) return null

  const show = (value: string, label: string, color?: string) => ({
    onPointerMove: (e: React.PointerEvent) => setTip({ x: e.clientX, y: e.clientY, value, label, color }),
    onPointerLeave: () => setTip(null),
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      const b = e.currentTarget.getBoundingClientRect()
      setTip({ x: b.left + b.width / 2, y: b.top, value, label, color })
    },
    onBlur: () => setTip(null),
    tabIndex: 0,
    'aria-label': `${label}: ${value}`,
  })

  return (
    <>

      {has('c-size') && (
      <Panel
        id="c-size" title="Central platform by company size"
        summary={data.say.platform}
        note={`Share of organisations in each staff band. ${data.unsized} organisations with no published size are left out.`}
      >
        <Legend items={[...PLATFORMS.map(([, l], i) => [l, SLOT[i]] as [string, string]), ['Everything else', OTHER]]} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {data.platformBySize.map((band) => (
            <div key={band.label} className="viz-row">
              <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
                {band.label}
                <div style={{ fontSize: 12, color: 'var(--faint)' }}>{band.total} organisations</div>
              </div>
              <div style={{ display: 'flex', gap: 2, height: 30 }}>
                {band.parts.map((p) =>
                  p.n ? (
                    <div
                      key={p.label}
                      className="viz-mark"
                      {...show(`${p.n} of ${band.total} (${pct(p.n, band.total)}%)`, `${band.label} · ${p.label}`, p.color)}
                      style={{ flex: `${p.n} 0 0`, minWidth: 3, background: p.color, borderRadius: 4, display: 'flex', alignItems: 'center', paddingLeft: 8, overflow: 'hidden' }}
                    >
                      {pct(p.n, band.total) >= 9 ? (
                        <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--viz-ink)' }}>{pct(p.n, band.total)}%</span>
                      ) : null}
                    </div>
                  ) : null,
                )}
              </div>
            </div>
          ))}
        </div>
      </Panel>
      )}

      {has('c-typical') && (
      <Panel
        id="c-typical" title="Typical stack in each size band"
        summary={data.say.typical}
        note="The most-named choice in each layer, with the share of that band that names it. Shares are low where few sources describe the layer."
      >
        <div style={{ overflowX: 'auto' }}>
          <table className="viz-table">
            <thead>
              <tr>
                <th>Staff</th>
                {data.typical.layers.map((l) => (
                  <th key={l}>{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.typical.rows.map((r) => (
                <tr key={r.band}>
                  <td>{r.band}</td>
                  {r.cells.map((c, i) => (
                    <td key={i}>
                      <span style={{ color: 'var(--foreground)' }}>{c.name}</span>{' '}
                      <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted-foreground)' }}>{c.share}%</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      )}

      {has('c-tools-size') && (
      <Panel
        id="c-tools-size" title="How often each tool is named, by company size"
        summary={data.say.heat}
        note="Share of organisations in each staff band whose sources name the tool. Darker means more often."
      >
        <div style={{ overflowX: 'auto' }}>
          <table className="viz-table viz-heat">
            <thead>
              <tr>
                <th>Tool</th>
                {SIZES.map(([, l]) => (
                  <th key={l}>{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.heat.map((r) => (
                <tr key={r.tool}>
                  <td>{r.tool}</td>
                  {r.cells.map((c, i) => (
                    <td
                      key={i}
                      className="viz-mark"
                      {...show(`${c.n} of ${c.total} (${c.share}%)`, `${r.tool} · ${SIZES[i][1]} staff`)}
                      style={{
                        background: c.share ? `color-mix(in srgb, var(--viz-1) ${Math.round(12 + (78 * c.share) / data.heatMax)}%, var(--card))` : 'transparent',
                        color: c.share ? 'var(--foreground)' : 'var(--faint)',
                      }}
                    >
                      {c.share ? `${c.share}%` : '·'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      )}

      {has('c-layers') && (
      <Panel id="c-layers" title="Most-named tools in each layer" note="Number of organisations whose sources name the tool." summary={data.say.layers}>
        <div className="g4" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
          {data.layers.map((layer) => (
            <div key={layer.name} style={{ background: 'var(--raised)', border: '1px solid var(--border-card)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
              <span className="eyebrow">{layer.name}</span>
              {layer.tools.map((t) => (
                <div key={t.name} className="viz-mark" {...show(`${t.n} organisations`, t.name)} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 6.5rem) minmax(0, 1fr) 2.2rem', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12.5, color: 'var(--text-2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</span>
                  <span style={{ height: 10, display: 'block' }}>
                    <span style={{ display: 'block', height: '100%', width: `${Math.max(2, (100 * t.n) / data.layerMax)}%`, background: SLOT[0], borderRadius: '0 4px 4px 0' }} />
                  </span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--muted-foreground)', textAlign: 'right' }}>{t.n}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Panel>
      )}


      {has('c-year') && (
      <Panel
        id="c-year" title="Year of the source, by kind of evidence"
        summary={data.say.years}
        note={`Organisations by the year of their newest source. ${data.undated} rows have no date and are left out.`}
      >
        <Legend items={EVIDENCE.map((e, i) => [e, SLOT[i]] as [string, string])} />
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 220, paddingTop: 8, borderBottom: '1px solid var(--border)' }}>
          {data.years.map((y) => (
            <div key={y.year} style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-end', height: '100%', gap: 2, minWidth: 0 }}>
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--muted-foreground)', textAlign: 'center' }}>{y.total}</span>
              {EVIDENCE.map((e, i) => y.by[i] ? (
                <div
                  key={e}
                  className="viz-mark"
                  {...show(`${y.by[i]} organisations`, `${y.year} · ${e}`, SLOT[i])}
                  style={{ height: `${(86 * y.by[i]) / data.yearMax}%`, minHeight: 3, background: SLOT[i], borderRadius: i === lastIndex(y.by) ? '4px 4px 0 0' : 0 }}
                />
              ) : null).reverse()}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {data.years.map((y) => (
            <span key={y.year} className="mono" style={{ flex: '1 1 0', fontSize: 11.5, color: 'var(--muted-foreground)', textAlign: 'center', minWidth: 0 }}>
              {`’${String(y.year).slice(2)}`}
            </span>
          ))}
        </div>
      </Panel>
      )}

      {tip ? (
        <div role="tooltip" className="viz-tip" style={{ left: Math.min(tip.x + 14, (typeof window !== 'undefined' ? window.innerWidth : 1440) - 240), top: tip.y + 14 }}>
          <strong>{tip.value}</strong>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {tip.color ? <span style={{ width: 12, height: 2, background: tip.color, display: 'inline-block' }} /> : null}
            {tip.label}
          </span>
        </div>
      ) : null}
    </>
  )
}

function typicalSay(t: { layers: string[]; rows: Array<{ band: string; cells: Array<{ name: string; share: number }> }> }) {
  const col = (layer: string) => t.layers.indexOf(layer)
  const change = (layer: string) => {
    const i = col(layer)
    const first = t.rows[0]?.cells[i]?.name
    const at = t.rows.findIndex((r) => r.cells[i]?.name !== first)
    return at < 0 ? null : { from: first, to: t.rows[at].cells[i].name, band: (t.rows[at].band.match(/[\d,]+/) ?? [t.rows[at].band])[0] }
  }
  const small = t.rows[0]
  const parts = [`Smaller organisations describe a bought, assembled stack: ${small.cells[col('Platform')].name}, ${small.cells[col('Ingestion')].name} and ${small.cells[col('Transform')].name}.`]
  const changes = ([['Transform', 'transform tool'], ['Platform', 'platform']] as const)
    .map(([layer, word]) => ({ c: change(layer), word }))
    .filter((x) => x.c)
  const bands = [...new Set(changes.map((x) => x.c!.band))]
  for (const band of bands) {
    const here = changes.filter((x) => x.c!.band === band).map((x) => `${x.c!.to} replaces ${x.c!.from} as the most-named ${x.word}`)
    parts.push(`From ${band} staff up, ${here.join(' and ')}.`)
  }
  const orch = t.rows.map((r) => r.cells[col('Orchestration')].name)
  if (orch.every((o) => o === orch[0])) parts.push(`${orch[0]} is the most-named orchestrator in every band.`)
  return parts.join(' ')
}

function lastIndex(by: number[]) {
  // Segments are drawn in reverse, so the top one is the highest evidence index with a value.
  for (let i = by.length - 1; i >= 0; i -= 1) if (by[i]) return i
  return 0
}

export function Panel({ id, title, note, summary, children }: { id?: string; title: string; note: string; summary?: string; children: ReactNode }) {
  return (
    <div id={id} style={{ display: 'flex', flexDirection: 'column', gap: 14, scrollMarginTop: 84 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <h3 style={{ margin: 0, fontSize: 17, fontWeight: 500, letterSpacing: '-0.01em' }}>{title}</h3>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--muted-foreground)' }}>{note}</p>
      </div>
      {children}
      {summary ? <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: 'var(--text-2)' }}>{summary}</p> : null}
    </div>
  )
}

export function Legend({ items }: { items: Array<[string, string]> }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', fontSize: 12.5, color: 'var(--text-3)' }}>
      {items.map(([label, color]) => (
        <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: color }} />
          {label}
        </span>
      ))}
    </div>
  )
}

function summarise(rows: Row[]) {
  const sets = rows.map(toolSet)
  const sized = SIZES.map(([key, label]) => {
    const idx = rows.map((r, i) => (r.size === key ? i : -1)).filter((i) => i >= 0)
    return { key, label, idx }
  })
  const known = new Set(PLATFORMS.map(([k]) => k))

  const platformBySize = sized.map((b) => {
    const parts = PLATFORMS.map(([k, l], i) => ({ label: l, color: SLOT[i], n: b.idx.filter((j) => rows[j].platform === k).length }))
    parts.push({ label: 'Everything else', color: OTHER, n: b.idx.filter((j) => !known.has(rows[j].platform)).length })
    return { label: b.label, total: b.idx.length, parts }
  })

  const heat = HEAT_TOOLS.map((tool) => ({
    tool,
    cells: sized.map((b) => {
      const n = b.idx.filter((j) => sets[j].has(tool)).length
      return { n, total: b.idx.length, share: pct(n, b.idx.length) }
    }),
  }))
  const heatMax = Math.max(1, ...heat.flatMap((r) => r.cells.map((c) => c.share)))

  const count = (tool: string) => sets.filter((s) => s.has(tool)).length
  const layers = LAYERS.map(([name, tools]) => ({
    name,
    tools: tools.map((t) => ({ name: t, n: count(t) })).filter((t) => t.n > 0).sort((a, b) => b.n - a.n),
  }))
  const layerMax = Math.max(1, ...layers.flatMap((l) => l.tools.map((t) => t.n)))

  const typicalLayers: Array<[string, string[]]> = [
    ['Platform', []],
    ['Ingestion', LAYERS[0][1]],
    ['Transform', LAYERS[1][1]],
    ['Orchestration', LAYERS[2][1]],
    ['BI', LAYERS[6][1]],
  ]
  const typical = {
    layers: typicalLayers.map(([l]) => l),
    rows: sized.map((b) => ({
      band: b.label,
      cells: typicalLayers.map(([layer, tools]) => {
        const tally = new Map<string, number>()
        if (layer === 'Platform') {
          for (const j of b.idx) if (known.has(rows[j].platform)) tally.set(rows[j].platform, (tally.get(rows[j].platform) || 0) + 1)
        } else {
          for (const j of b.idx) for (const t of tools) if (sets[j].has(t)) tally.set(t, (tally.get(t) || 0) + 1)
        }
        const [name, n] = [...tally.entries()].sort((a, c) => c[1] - a[1])[0] ?? ['None named', 0]
        const label = PLATFORMS.find(([k]) => k === name)?.[1] ?? name
        return { name: label, share: pct(n, b.idx.length) }
      }),
    })),
  }

  const yearMap = new Map<number, number[]>()
  let undated = 0
  for (const r of rows) {
    const y = Number(r.year)
    if (!y) {
      undated += 1
      continue
    }
    const by = yearMap.get(y) ?? EVIDENCE.map(() => 0)
    const e = EVIDENCE.indexOf(r.evidence)
    by[e < 0 ? EVIDENCE.indexOf('Press') : e] += 1
    yearMap.set(y, by)
  }
  const ys = [...yearMap.keys()]
  const years: Array<{ year: number; by: number[]; total: number }> = []
  for (let y = Math.min(...ys); y <= Math.max(...ys); y += 1) {
    const by = yearMap.get(y) ?? EVIDENCE.map(() => 0)
    years.push({ year: y, by, total: by.reduce((a, b) => a + b, 0) })
  }
  const yearMax = Math.max(1, ...years.map((y) => y.total))

  const lead = (b: (typeof platformBySize)[number]) => [...b.parts.slice(0, -1)].sort((x, y) => y.n - x.n)[0]
  const first = platformBySize[0]
  const last = platformBySize[platformBySize.length - 1]
  const heatOf = (tool: string) => heat.find((r) => r.tool === tool)!.cells
  const fiv = heatOf('Fivetran')
  const spk = heatOf('Spark')
  const dbt = heatOf('dbt')
  const named = (t: string) => count(t)
  const dated = years.reduce((a, y) => a + y.total, 0)
  const recent = years.filter((y) => y.year >= 2024).reduce((a, y) => a + y.total, 0)
  const firstHandRecent = years.filter((y) => y.year >= 2024).reduce((a, y) => a + y.by[0], 0)
  const lakeShares = platformBySize.map((b) => pct(b.parts[4].n, b.total))
  const fromVendor = (band: number) => sized[band].idx.filter((j) => rows[j].evidence === 'Vendor')
  const databricks = (band: number) => {
    const own = sized[band].idx.filter((j) => rows[j].evidence !== 'Vendor')
    return pct(own.filter((j) => rows[j].platform === 'Databricks').length, own.length)
  }
  const say = {
    platform: `${lead(first).label} is the most common centre for organisations under 500 staff (${pct(lead(first).n, first.total)}%), and ${lead(last).label} for those with 20,000 or more (${pct(lead(last).n, last.total)}%). Organisations that run their own open lake make up ${Math.min(...lakeShares)}% to ${Math.max(...lakeShares)}% of each band. Read this with care: suppliers wrote about ${fromVendor(0).length} of the ${first.total} small organisations, mostly their own customers. Without suppliers' stories, Databricks is at ${databricks(1)}%, ${databricks(2)}% and ${databricks(3)}% in the three bands from 500 staff up.`,
    typical: typicalSay(typical),
    heat: `Fivetran is named by ${fiv[0].share}% of organisations under 500 staff and ${fiv[3].share}% of the largest. Spark goes the other way, from ${spk[0].share}% to ${spk[3].share}%. dbt is named by ${dbt[0].share}% of small organisations and ${dbt[3].share}% of the largest. Many of the small organisations come from Fivetran's own customer stories, and many of the largest from Databricks'.`,
    layers: `Spark (${named('Spark')}) and dbt (${named('dbt')}) are named more than any tool apart from the platforms themselves. Delta Lake (${named('Delta Lake')}) is named more often than Iceberg (${named('Iceberg')}), and Airflow (${named('Airflow')}) more than every other orchestrator combined.`,
    years: `${recent} of the ${dated} dated organisations (${pct(recent, dated)}%) have a source from 2024 or later, ${firstHandRecent} of them first-hand. Most of this picture is recent.`,
  }

  return {
    say,
    platformBySize,
    unsized: rows.length - sized.reduce((a, b) => a + b.idx.length, 0),
    heat,
    heatMax,
    layers,
    layerMax,
    typical,
    years,
    yearMax,
    undated,
  }
}
