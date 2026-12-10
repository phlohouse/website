import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'
import { SectionRibbon } from '../components/Flourishes'
import rawStacks from '../data/stacks.json'

type Stack = {
  id: string
  name: string
  group: string
  sector: string
  type: string
  platform: string
  store: string
  ingestion: string
  transform: string
  pattern: string
  published: string
  context: string
  lesson: string
  region: string
  country: string
  evidence: string
  year: number | null
  size: string
  tools: string[]
  facts: [string, string][]
  links: [string, string][]
}

const STACKS = rawStacks as Stack[]

export const Route = createFileRoute('/stacks')({
  head: () => ({
    meta: [
      { title: 'Data stacks around the world | Phlo' },
      {
        name: 'description',
        content:
          'What hundreds of organisations say they run for storage, ingestion and transformation, with sources for every row.',
      },
    ],
  }),
  component: StacksRoute,
})

const GROUPS = ['Companies', 'Science and research', 'Cell and gene therapy']
const REGIONS = [
  'North America',
  'UK and Ireland',
  'Europe',
  'Asia',
  'Australia and New Zealand',
  'Latin America',
  'Middle East and Africa',
  'Global',
]
const EVIDENCE = ['First-hand', 'Vendor', 'Press', 'Job ad']
const SIZES = [
  'Small (under 500)',
  'Mid-size (500 to 4,999)',
  'Large (5,000 to 19,999)',
  'Enterprise (20,000+)',
]
const TAIL = ['Not published', 'Software vendor']

const FINDINGS: [string, string][] = [
  ['Size picks the platform', 'Of 155 companies under 500 staff, 72 centre on Snowflake and only five run their own open lake. Among the 170 with 5,000 staff or more, Databricks leads and twenty run their own lake, almost all consumer internet or payments firms at petabyte scale.'],
  ['Most stacks are bought, then assembled', 'Snowflake, Databricks and BigQuery are the centre for 389 of 643 organisations. Small and mid-size teams add the same few parts around them: Fivetran (160), dbt (220), Airflow (161) and Looker or Tableau.'],
  ['dbt lives on warehouses', 'Two thirds of the 220 organisations that name dbt run it on Snowflake or BigQuery; seventeen run it on Databricks. Self-built lakes mostly use Spark and Trino without it. Wise is the exception worth knowing: dbt on Trino over 3+ PB of Iceberg.'],
  ['Iceberg is where platforms meet', 'Sixty-nine organisations name Iceberg, and half of them do not run their own lake: they use it beside Snowflake, BigQuery or Databricks so other engines can read the same tables. Unity Catalog (64) and Glue (13) are the catalogues named most; Nessie appears twice and Polaris not at all.'],
  ['Airflow still runs most pipelines', 'Airflow is named by 161 organisations, Dagster by 33 and Prefect by 11. Newer orchestrators show up mostly at small and mid-size companies.'],
  ['Regulated organisations buy managed platforms', 'Banks (JPMorgan, Capital One, ING, Nubank, Monzo) and health bodies (NHS England, Mayo Clinic, Genomics England) run on AWS, Snowflake, Databricks, Google Cloud or Foundry. Very few organisations here run on their own hardware.'],
  ['Running it is why teams leave', 'Booking.com, Rakuten, Jumia, Spotify, Amgen and Commonwealth Bank moved off self-run platforms because they were hard to operate, not slow. Moves the other way (Notion, Zomato, Trendyol, TRM Labs, Cloudinary) were about cost at very large volume or running outside one cloud.'],
  ['Leaving Hadoop splits two ways', 'Organisations leaving Hadoop-era estates go roughly half to a managed warehouse and half to open Iceberg tables.'],
  ['Asia builds its own formats', 'ByteDance runs Hudi and Iceberg at exabyte scale, and Alibaba wrote Paimon and Fluss. Shopee, Flipkart, Grab, Zomato and Coupang all run open lakes with Spark, Flink and Trino.'],
  ['Science is files first', 'Instruments and sequencers produce huge files, metadata lives in ELN and LIMS, and only results reach a warehouse. TetraScience, Benchling and Illumina sell the step that turns files into tables.'],
  ['Sharing is replacing file transfer', 'Pfizer replaced SFTP and email with Snowflake sharing. Benchling and Atlassian share straight into customers’ platforms, and a global CRO delivers through Snowflake sharing, Delta Sharing and SFTP.'],
  ['Cell and gene therapy publishes least', 'Of fourteen CGT developers, CDMOs and vendors, only Resilience describes a data platform. Job ads show batch data moving into JMP, Minitab and Power BI by hand.'],
]

type SortKey = 'name' | 'where' | 'sector' | 'platform' | 'store' | 'ingestion' | 'transform' | 'evidence'
type Filters = { q: string; group: string; region: string; platform: string; size: string; evidence: string }
type Pop = { id: string; pinned: boolean; left: number; top: number; width: number; maxH: number }

const EMPTY: Filters = { q: '', group: '', region: '', platform: '', size: '', evidence: '' }

const KEY: Record<SortKey, (o: Stack) => string | number> = {
  name: (o) => o.name.toLowerCase(),
  where: (o) => o.country || o.region,
  sector: (o) => o.sector,
  platform: (o) => o.platform,
  store: (o) => o.store,
  ingestion: (o) => o.ingestion,
  transform: (o) => o.transform,
  evidence: (o) => EVIDENCE.indexOf(o.evidence),
}

function StacksRoute() {
  const [f, setF] = useState<Filters>(EMPTY)
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'name', dir: 1 })
  const [pop, setPop] = useState<Pop | null>(null)
  const closeTimer = useRef<number | undefined>(undefined)

  const platforms = useMemo(() => {
    const counts = new Map<string, number>()
    STACKS.forEach((o) => counts.set(o.platform, (counts.get(o.platform) ?? 0) + 1))
    return [...counts.keys()].sort(
      (a, b) => TAIL.indexOf(a) - TAIL.indexOf(b) || counts.get(b)! - counts.get(a)! || a.localeCompare(b),
    )
  }, [])

  const list = useMemo(() => {
    const words = f.q.toLowerCase().split(/\s+/).filter(Boolean)
    const rows = STACKS.filter((o) => {
      if (f.group && o.group !== f.group) return false
      if (f.region && o.region !== f.region) return false
      if (f.platform && o.platform !== f.platform) return false
      if (f.size && o.size !== f.size) return false
      if (f.evidence && o.evidence !== f.evidence) return false
      if (words.length) {
        const hay = [o.name, o.type, o.country, o.region, o.sector, o.platform, o.store, o.ingestion, o.transform, o.pattern, o.tools.join(' '), o.context, o.lesson, o.facts.map((x) => x.join(' ')).join(' ')]
          .join(' ')
          .toLowerCase()
        if (!words.every((w) => hay.includes(w))) return false
      }
      return true
    })
    const k = KEY[sort.key]
    return rows.sort((a, b) => {
      const x = k(a)
      const y = k(b)
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
      return sort.dir * c || a.name.localeCompare(b.name)
    })
  }, [f, sort])

  useEffect(() => {
    const close = () => setPop((p) => (p && !p.pinned ? null : p))
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setPop(null)
    window.addEventListener('scroll', close, { passive: true })
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('scroll', close)
      window.removeEventListener('keydown', esc)
    }
  }, [])

  const set = (key: keyof Filters) => (value: string) => {
    setF((prev) => ({ ...prev, [key]: value }))
    setPop(null)
  }

  const openAt = (el: HTMLElement, id: string, pinned: boolean) => {
    window.clearTimeout(closeTimer.current)
    const r = el.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const width = Math.min(420, vw - 24)
    if (vw < 720) {
      const top = Math.min(r.bottom + 8, vh - 200)
      setPop({ id, pinned, left: 12, top, width, maxH: vh - top - 12 })
      return
    }
    const left = Math.min(r.left, vw - width - 12)
    const below = vh - r.top - 16
    const top = below > 320 ? r.top : Math.max(12, vh - 520)
    setPop({ id, pinned, left, top, width, maxH: vh - top - 12 })
  }

  const scheduleClose = () => {
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => setPop((p) => (p && !p.pinned ? null : p)), 220)
  }

  const regionsSeen = REGIONS.filter((r) => STACKS.some((o) => o.region === r))
  const firstHand = STACKS.filter((o) => o.evidence === 'First-hand').length
  const org = pop ? STACKS.find((o) => o.id === pop.id) ?? null : null

  return (
    <div className="min-h-screen overflow-x-clip bg-surface docs-canvas">
      <Header />
      <main className="relative isolate border-t border-line/70">
        <div className="docs-ribbon" aria-hidden="true" />

        <section className="relative mx-auto grid max-w-[92rem] gap-10 px-6 py-14 sm:px-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(22rem,0.6fr)] lg:items-end lg:py-20">
          <SectionRibbon className="opacity-60" />
          <div>
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
              Research · updated 10 Dec 2026
            </div>
            <h1 className="font-display mt-5 max-w-[16ch] text-[3rem] font-semibold leading-[1] text-ink sm:text-[4.6rem]">
              Data stacks around the world.
            </h1>
            <p className="mt-6 max-w-3xl text-[1.05rem] leading-8 text-body">
              What {STACKS.length} organisations say they run: where they keep their data, how
              it gets there and what shapes it. Every row links to its sources and says how
              strong they are.
            </p>
          </div>
          <div className="hub-metric-strip grid-cols-2">
            <Metric value={STACKS.length} label="organisations" />
            <Metric value={regionsSeen.filter((r) => r !== 'Global').length} label="regions" />
            <Metric value={new Set(STACKS.map((o) => o.sector)).size} label="sectors" />
            <Metric value={firstHand} label="described first-hand" />
          </div>
        </section>

        <section className="hub-section" id="table">
          <div className="hub-section-heading">
            <span>Every stack</span>
            <p>Sort any column, filter, and hover or tap the i for the full story and sources.</p>
          </div>

          <div className="stacks-filters">
            <label className="stacks-search">
              <span className="sr-only">Search</span>
              <input
                type="search"
                placeholder="Search a name, tool or idea, e.g. Iceberg, CDC, Fivetran"
                value={f.q}
                onChange={(e) => set('q')(e.target.value)}
              />
            </label>
            <Select label="Group" all="All groups" value={f.group} options={GROUPS} onChange={set('group')} />
            <Select label="Region" all="All regions" value={f.region} options={REGIONS} onChange={set('region')} />
            <Select label="Central platform" all="All platforms" value={f.platform} options={platforms} onChange={set('platform')} />
            <Select label="Size" all="Any size" value={f.size} options={SIZES} onChange={set('size')} />
            <Select label="Evidence" all="Any evidence" value={f.evidence} options={EVIDENCE} onChange={set('evidence')} />
            <button type="button" className="stacks-clear" onClick={() => { setF(EMPTY); setPop(null) }}>
              Clear
            </button>
          </div>

          <p className="mt-3 font-mono text-xs text-muted" aria-live="polite">
            {list.length === STACKS.length
              ? `Showing all ${STACKS.length} organisations`
              : `Showing ${list.length} of ${STACKS.length} organisations`}
          </p>

          <div className="stacks-table-wrap">
            <table className="stacks-table">
              <thead>
                <tr>
                  <th className="w-10"><span className="sr-only">Details</span></th>
                  {(
                    [
                      ['name', 'Organisation'],
                      ['where', 'Where'],
                      ['sector', 'Sector'],
                      ['platform', 'Central platform'],
                      ['store', 'Store'],
                      ['ingestion', 'Ingestion'],
                      ['transform', 'Transform'],
                      ['evidence', 'Evidence'],
                    ] as [SortKey, string][]
                  ).map(([key, label]) => (
                    <th key={key} aria-sort={sort.key === key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
                      <button
                        type="button"
                        onClick={() => setSort((s) => ({ key, dir: s.key === key ? (-s.dir as 1 | -1) : 1 }))}
                      >
                        {label}
                        {sort.key === key ? (sort.dir > 0 ? ' ↑' : ' ↓') : ''}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <button
                        type="button"
                        className="stacks-info"
                        aria-label={`Details and sources for ${o.name}`}
                        aria-expanded={pop?.id === o.id}
                        onPointerEnter={(e: ReactPointerEvent<HTMLButtonElement>) => {
                          if (e.pointerType === 'touch' || pop?.pinned) return
                          openAt(e.currentTarget, o.id, false)
                        }}
                        onPointerLeave={() => !pop?.pinned && scheduleClose()}
                        onClick={(e: ReactMouseEvent<HTMLButtonElement>) => {
                          if (pop?.pinned && pop.id === o.id) setPop(null)
                          else openAt(e.currentTarget, o.id, true)
                        }}
                      >
                        i
                      </button>
                    </td>
                    <td>
                      <div className="font-semibold text-ink">{o.name}</div>
                      <div className="text-xs text-muted">{o.type}</div>
                    </td>
                    <td>
                      <div>{o.country || o.region}</div>
                      {o.country ? <div className="text-xs text-muted">{o.region}</div> : null}
                    </td>
                    <td>{o.sector}</td>
                    <td><span className="stacks-platform">{o.platform}</span></td>
                    <td>{o.store}</td>
                    <td>{o.ingestion}</td>
                    <td>{o.transform}</td>
                    <td>
                      <span className={`stacks-ev stacks-ev-${o.evidence.replace(/[^a-z]/gi, '').toLowerCase()}`}>{o.evidence}</span>
                      {o.year ? <div className="mt-1 font-mono text-[11px] text-muted">{o.year}</div> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {list.length === 0 ? (
              <p className="p-6 text-sm text-body">No organisation matches these filters. Clear them to see all.</p>
            ) : null}
          </div>
        </section>

        <section className="hub-section">
          <div className="hub-section-heading">
            <span>Patterns</span>
            <p>Twelve patterns that hold across regions and sectors, with the organisations behind each.</p>
          </div>
          <div className="hub-link-grid">
            {FINDINGS.map(([title, body], i) => (
              <div key={title} className="hub-page-card stacks-finding">
                <span className="hub-page-number">{String(i + 1).padStart(2, '0')}</span>
                <h2>{title}</h2>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="hub-section">
          <div className="hub-section-heading">
            <span>Platform by region</span>
            <p>Each cell counts organisations; darker means more.</p>
          </div>
          <Matrix regions={regionsSeen} platforms={platforms} />
        </section>

        <section className="hub-section">
          <div className="hub-section-heading">
            <span>How to read this</span>
            <p>
              This is what organisations publish, not a market survey. Teams that build their own
              stack write about it; teams that buy appear in the seller&apos;s case study. Large
              companies dominate the hand-researched rows.
            </p>
          </div>
          <div className="stacks-notes">
            <p><b>First-hand</b>: the organisation&apos;s own engineering blog, documentation or paper, or a talk, podcast or video by its own staff, including talks at vendor conferences such as Data + AI Summit, Snowflake Summit or re:Invent.</p>
            <p><b>Vendor</b>: a case study or page published by a supplier.</p>
            <p><b>Press</b>: news or trade press.</p>
            <p><b>Job ad</b>: the stack is inferred from job adverts, the weakest signal.</p>
            <p>About 500 rows come from a wider automated sweep of supplier customer-story libraries (Fivetran, Databricks, dbt, Hightouch, Atlan and others), engineering blogs and job boards, with company size from public headcounts. Every link was checked to load, but those rows were not read line by line, and tool counts lean towards the suppliers whose libraries were swept.</p>
            <p>The year is the latest year named in the sources, where one is given. Rows with the same central platform can still differ a lot below it, so read the details before comparing.</p>
            <p>
              Know a stack that should be here, or see one that&apos;s wrong?{' '}
              <a href="https://github.com/phlohouse/website/issues">Open an issue</a> with a public source.
            </p>
          </div>
        </section>
      </main>
      <Footer />

      {org && pop ? (
        <div
          role="dialog"
          aria-label={`${org.name} details`}
          className="stacks-pop"
          style={{ left: pop.left, top: pop.top, width: pop.width, maxHeight: pop.maxH } as CSSProperties}
          onPointerEnter={() => window.clearTimeout(closeTimer.current)}
          onPointerLeave={() => !pop.pinned && scheduleClose()}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-base font-semibold text-ink">{org.name}</div>
              <div className="text-sm text-body">{org.type}</div>
              <div className="mt-1 font-mono text-[11px] text-muted">
                {[org.country, org.region].filter(Boolean).join(' · ')}
                {org.year ? ` · ${org.year}` : ''}
              </div>
            </div>
            <button type="button" className="stacks-close" aria-label="Close" onClick={() => setPop(null)}>
              ×
            </button>
          </div>
          {org.lesson ? <p className="stacks-lesson">{org.lesson}</p> : null}
          <dl className="stacks-kv">
            {(
              [
                ['Size', org.size],
                ['Store', org.store],
                ['Ingestion', org.ingestion],
                ['Transform', org.transform],
                ['Pattern', org.pattern],
                ['Published', org.group === 'Cell and gene therapy' ? org.published : ''],
              ] as [string, string][]
            )
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
          {org.tools.length ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {org.tools.map((t) => (
                <span key={t} className="stacks-tool">{t}</span>
              ))}
            </div>
          ) : null}
          {org.context ? <p className="mt-3 text-sm text-body">{org.context}</p> : null}
          {org.facts.length ? (
            <ul className="stacks-facts">
              {org.facts.map(([k, v], i) => (
                <li key={i}>
                  {k ? <b>{k}: </b> : null}
                  {v}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-3 text-xs text-muted">Sources · {org.evidence}</div>
          <ul className="stacks-links">
            {org.links.map(([href, title]) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noreferrer noopener">{title || href}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function Metric({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  )
}

function Select({
  label,
  all,
  value,
  options,
  onChange,
}: {
  label: string
  all: string
  value: string
  options: string[]
  onChange: (v: string) => void
}) {
  return (
    <select aria-label={label} className="stacks-select" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{all}</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  )
}

function Matrix({ regions, platforms }: { regions: string[]; platforms: string[] }) {
  const count = (r: string, p: string) => STACKS.filter((o) => o.region === r && o.platform === p).length
  let max = 1
  regions.forEach((r) => platforms.forEach((p) => (max = Math.max(max, count(r, p)))))
  return (
    <div className="stacks-table-wrap mt-8">
      <table className="stacks-matrix">
        <thead>
          <tr>
            <th>Region</th>
            {platforms.map((p) => (
              <th key={p}>{p}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {regions.map((r) => (
            <tr key={r}>
              <th scope="row">{r}</th>
              {platforms.map((p) => {
                const n = count(r, p)
                const pct = n ? Math.round(12 + (n / max) * 70) : 0
                return (
                  <td
                    key={p}
                    style={{
                      background: n ? `color-mix(in oklch, var(--color-brand) ${pct}%, white)` : undefined,
                      color: pct > 45 ? 'white' : undefined,
                    }}
                  >
                    {n || '·'}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
