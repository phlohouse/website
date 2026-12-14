import { Fragment, useState } from 'react'
import { Legend, OTHER, Panel, SLOT } from './StacksCharts'

type Org = { company: string; from: string | null; url: string; conf: string; own: boolean }
export type Talks = {
  totals: { talks: number; user: number; vendor: number; first: number; last: number }
  conferences: Array<{ conference: string; host: string; talks: number; user: number; independent: boolean }>
  moves: Array<{ to: string; n: number; own: number; orgs: Org[] }>
  leaving: Array<{ tool: string; n: number; orgs: string[] }>
  problems: Array<{ category: string; kind: string; talks: number; of: number }>
  problemWords: Record<string, string[]>
}

type Tip = { x: number; y: number; value: string; label: string } | null

const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : 0)
const safe = (u: string) => (/^https:\/\/www\.youtube\.com\//.test(u || '') ? u : '')

export function StacksTalks({ talks }: { talks: Talks }) {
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

  const T = talks.totals
  const confs = talks.conferences.filter((c) => c.talks > 0)
  const confMax = Math.max(1, ...confs.map((c) => c.talks))
  const indep = confs.filter((c) => c.independent).reduce((a, c) => a + c.talks, 0)
  const top = confs[0]

  const moves = talks.moves
  const movesN = moves.reduce((a, m) => a + m.n, 0)
  const movesOwn = moves.reduce((a, m) => a + m.own, 0)
  const shown = moves.filter((m) => m.n > 1)
  const singles = moves.filter((m) => m.n === 1)
  const leaving = talks.leaving.filter((l) => l.n > 1)

  const cats = [...new Set(talks.problems.map((p) => p.category))]
  const share = (cat: string, kind: string) => {
    const r = talks.problems.find((p) => p.category === cat && p.kind === kind)
    return r ? { p: (100 * r.talks) / r.of, n: r.talks, of: r.of } : { p: 0, n: 0, of: 0 }
  }
  const byUser = cats.slice().sort((a, b) => share(b, 'end user').p - share(a, 'end user').p)
  const pMax = Math.max(1, ...cats.flatMap((c) => [share(c, 'end user').p, share(c, 'vendor').p]))
  const rare = byUser.slice(-4)
  const lead = byUser.slice(0, 2)

  const link = (o: Org, extra?: string) => {
    const u = safe(o.url)
    return (
      <>
        {u ? (
          <a href={u} target="_blank" rel="noopener" title={`${o.conf}: the moment the speaker says it`}>
            {o.company}
          </a>
        ) : (
          o.company
        )}
        {extra ? <span style={{ color: 'var(--faint)' }}>{extra}</span> : null}
      </>
    )
  }

  return (
    <section id="talks" className="tile-v" style={{ background: 'var(--card)', padding: 56, display: 'flex', flexDirection: 'column', gap: 40 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <span className="eyebrow">04 · Conference talks</span>
        <p className="big" style={{ margin: 0, maxWidth: 940, fontSize: 30, lineHeight: 1.3, letterSpacing: '-0.02em' }}>
          {T.talks.toLocaleString('en-GB')} talks, in the speakers' own words.{' '}
          <span style={{ color: 'var(--muted-foreground)' }}>
            Transcripts of conference talks from {T.first} to {T.last}: where they were given, the moves speakers describe and the problems they raise.
            Most were given on a supplier's own stage, so read them with the host in mind.
          </span>
        </p>
      </div>

      <Panel
        id="t-hosts" title="Where the talks were given"
        note={`Talks with captions on each conference's official YouTube playlists, by who runs the event. A talk counts as a user organisation's when the agenda, title or description names a speaker from a company that uses the tools rather than sells them (${T.user.toLocaleString('en-GB')} talks). The rest are by suppliers, organisers or unnamed speakers.`}
        summary={`${top ? `${top.conference}, run by ${top.host}, gave ${pct(top.talks, T.talks)}% of the talks and ${pct(top.user, T.user)}% of those by user organisations. ` : ''}Only ${pct(indep, T.talks)}% come from events not run by a data platform supplier or project.`}
      >
        <Legend items={[['Speaker from a user organisation', SLOT[0]], ['Supplier, organiser or not named', OTHER]]} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {confs.map((c) => (
            <div key={c.conference} className="viz-row">
              <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.3 }}>
                {c.conference}
                <div style={{ fontSize: 11.5, color: 'var(--faint)' }}>
                  {c.host}
                  {c.independent ? ' · independent' : ''}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 9rem', alignItems: 'center', gap: 8 }}>
                <span style={{ height: 14, display: 'flex', gap: 2, width: `${Math.max(1, (100 * c.talks) / confMax)}%` }}>
                  {c.user ? (
                    <span className="viz-mark" {...show(`${c.user} of ${c.talks} talks`, `${c.conference} · user organisations`)} style={{ flex: `${c.user} 0 0`, background: SLOT[0], borderRadius: c.user === c.talks ? '0 4px 4px 0' : 0, minWidth: 2 }} />
                  ) : null}
                  {c.talks - c.user ? (
                    <span className="viz-mark" {...show(`${c.talks - c.user} of ${c.talks} talks`, `${c.conference} · suppliers, organisers or not named`)} style={{ flex: `${c.talks - c.user} 0 0`, background: OTHER, borderRadius: '0 4px 4px 0', minWidth: 2 }} />
                  ) : null}
                </span>
                <span className="mono" style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
                  {c.talks.toLocaleString('en-GB')} <span style={{ color: 'var(--faint)' }}>· {c.user} user</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        id="t-moves" title="Moves speakers describe, and whose stage they described them on"
        note={`A speaker from a user organisation says in the first person that it moved, or is moving, to a tool (${movesN} organisation and destination pairs). Found by phrase matching in the transcripts and read to drop false matches. Each name links to the moment in the talk. "On the destination's own stage" means every mention was at a conference run by the company or project behind the destination.`}
        summary={`${movesOwn} of ${movesN} moves were described at the destination's own conference. Databricks, Unity Catalog and dbt lead because their makers run the two biggest events here, not because talks sample the market evenly.${leaving.length ? ` Where speakers name what they left, it is most often ${leaving.slice(0, 2).map((l) => `${l.tool} (${l.n})`).join(' and ')}.` : ''}`}
      >
        <div style={{ overflowX: 'auto' }}>
          <table className="viz-table">
            <thead>
              <tr>
                <th>Moved to</th>
                <th>Organisations</th>
                <th>On its own stage</th>
                <th>Who, and from what where named</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((m) => (
                <tr key={m.to}>
                  <td style={{ color: 'var(--foreground)' }}>{m.to}</td>
                  <td className="mono">{m.n}</td>
                  <td>
                    <span style={{ display: 'grid', gridTemplateColumns: '5rem 3.5rem', alignItems: 'center', gap: 8 }}>
                      <span style={{ height: 10, display: 'flex', gap: 2 }}>
                        {m.own ? <span className="viz-mark" {...show(`${m.own} of ${m.n}`, `${m.to} · told at its own conference`)} style={{ flex: `${m.own} 0 0`, background: SLOT[0], minWidth: 2 }} /> : null}
                        {m.n - m.own ? <span className="viz-mark" {...show(`${m.n - m.own} of ${m.n}`, `${m.to} · told elsewhere`)} style={{ flex: `${m.n - m.own} 0 0`, background: OTHER, borderRadius: '0 4px 4px 0', minWidth: 2 }} /> : null}
                      </span>
                      <span className="mono" style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>{pct(m.own, m.n)}%</span>
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'normal', minWidth: 300 }}>
                    {m.orgs.map((o, i) => (
                      <Fragment key={o.company}>
                        {i ? ', ' : ''}
                        {link(o, o.from ? ` from ${o.from}` : '')}
                      </Fragment>
                    ))}
                  </td>
                </tr>
              ))}
              {singles.length ? (
                <tr>
                  <td style={{ whiteSpace: 'normal' }}>One each</td>
                  <td className="mono">{singles.length}</td>
                  <td>
                    <span className="mono" style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
                      {singles.filter((m) => m.own).length} of {singles.length}
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'normal', minWidth: 300 }}>
                    {singles.map((m, i) => (
                      <Fragment key={m.to}>
                        {i ? '; ' : ''}
                        {link(m.orgs[0], ` ${m.orgs[0].from ? `${m.orgs[0].from} ` : ''}→ ${m.to}`)}
                      </Fragment>
                    ))}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <Legend items={[["On the destination's own stage", SLOT[0]], ['Elsewhere', OTHER]]} />
      </Panel>

      <Panel
        id="t-problems" title="Problems speakers bring up"
        note={`Share of talks that use each problem's words at least once, for speakers from user organisations (${T.user.toLocaleString('en-GB')} talks) and suppliers or organisers (${T.vendor.toLocaleString('en-GB')}). Word matching, not a reading of each talk: a speaker who says "at scale" counts towards Scale. The words matched most are shown under each problem.`}
        summary={`${lead.map((c) => `${c} (${Math.round(share(c, 'end user').p)}%)`).join(' and ')} come up most in user organisations' talks. ${rare.map((c, i) => (i ? c.toLowerCase() : c)).join(', ').replace(/, ([^,]*)$/, ' and $1')} come up in fewer than ${Math.ceil(Math.max(...rare.flatMap((c) => [share(c, 'end user').p, share(c, 'vendor').p])))}% of talks of either kind. ${cats.filter((c) => share(c, 'end user').p > share(c, 'vendor').p).length} of ${cats.length} problems come up more often in user organisations' talks than in suppliers'.`}
      >
        <Legend items={[['Speaker from a user organisation', SLOT[0]], ['Supplier, organiser or not named', OTHER]]} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {byUser.map((c) => (
            <div key={c} className="viz-row">
              <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.3 }}>
                {c}
                <div style={{ fontSize: 11.5, color: 'var(--faint)' }}>{(talks.problemWords[c] || []).join(', ')}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {(['end user', 'vendor'] as const).map((kind, i) => {
                  const r = share(c, kind)
                  return (
                    <div key={kind} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 6.5rem', alignItems: 'center', gap: 8 }}>
                      <span style={{ height: 12, display: 'block' }}>
                        <span
                          className="viz-mark"
                          {...show(`${r.n} of ${r.of} talks (${Math.round(r.p)}%)`, `${c} · ${kind === 'end user' ? 'user organisations' : 'suppliers and organisers'}`)}
                          style={{ display: 'block', height: '100%', width: `${Math.max(1, (100 * r.p) / pMax)}%`, background: i ? OTHER : SLOT[0], borderRadius: '0 4px 4px 0' }}
                        />
                      </span>
                      <span className="mono" style={{ fontSize: 12, color: 'var(--muted-foreground)' }}>
                        {Math.round(r.p)}% <span style={{ color: 'var(--faint)' }}>of {r.of.toLocaleString('en-GB')}</span>
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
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
