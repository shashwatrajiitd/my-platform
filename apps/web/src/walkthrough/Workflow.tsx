import { useRef, useState, useEffect, type PointerEvent, type CSSProperties } from 'react'
import {
  Check,
  LayoutGrid,
  Minus,
  Plus,
  Scan,
  Sparkles,
  Wrench,
  X,
  Maximize2,
  Minimize2,
  UserRound,
  CircleCheck,
  CircleAlert,
  ArrowUpRight,
} from 'lucide-react'
import { actors, layers, money } from './content'
import { figures } from './simulation'
import type { Actions } from './Core'
import { Validation as Review } from './Validation'
import { settle } from './motion'
import './workflow.css'

const roles: Record<string, [string, string, string]> = {
  Reader: ['order-reader', 'Source', 'Open order files and locate credits.'],
  Builder: ['revenue-builder', 'Transform', 'Match credits to the agreed rules.'],
  Validator: ['order-validator', 'Quality', 'Check counts, totals and dates.'],
  Reserve: ['reserve-agent', 'Backup', 'Take over a reassigned task.'],
  Orchestrator: ['run-coordinator', 'Orchestration', 'Assign work and collect results.'],
  'Date validator': ['credit-validator', 'Quality', 'Cross-check the returns ledger.'],
  'Context Layer': ['project-context', 'Shared context', 'Keep evidence with the definition.'],
  You: ['human-review', 'Approval', 'Review the handoff evidence.'],
}
const workers = ['Reader', 'Builder', 'Validator', 'Reserve']
const lime = '#10805a',
  orange = '#bc5c00',
  blue = '#4664bc',
  grey = '#727780',
  red = '#c23b37'
const home = { x: 0, y: 0, z: 1 }
type Point = [string, number, number]
type Edge = [number, number, string]
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))

export function Workflow({
  actions,
  p,
  select,
  openTrace,
}: {
  actions: Actions
  p: number
  select: (s: string) => void
  openTrace: () => void
}) {
  const { visit, live, run, choose, ride } = actions
  const { chapter: c, layer, attempt } = visit
  const [json, format] = useState(false)
  const [ask, explain] = useState(false)
  const [expanded, enlarge] = useState(false)
  const [view, move] = useState(home)
  const [picked, inspect] = useState({ name: '', config: live.config })
  const [flow, setFlow] = useState(false)
  const drag = useRef<{ id: number; x: number; y: number; agent: string } | null>(null)
  const plane = useRef<HTMLDivElement>(null)
  const config = c === 4
  const review = c === 7 || c === 8
  const extra = config
    ? live.config === 'validator'
    : run.decisions.some((d) => d.prompt === 'configure' && d.value === 'validator')
  useEffect(() => {
    if (config && extra)
      settle(plane.current?.querySelector('[data-worker="Date validator"]') ?? null, 0, -36)
  }, [config, extra])
  const selected = c === 5 ? live.focus || '' : picked.config === live.config ? picked.name : ''
  const local = live.events.filter((e) =>
    review ? e.layer === layer && e.attempt === attempt : e.chapter === c,
  )
  const handoff = local.at(-1)
  const failure = local
    .filter((e) => e.kind === 'failed' || e.kind === 'repaired' || e.kind === 'passed')
    .at(-1)
  const paused = c === 8 && !live.approved && !live.rejected
  const ready = local.some((e) => e.kind === 'handoff')
  const canRoute = run.waiting?.id === 'gate-1-1' && !run.decisions.some((d) => d.prompt === 'reroute-1-1')
  const absent = local.find((e) => e.kind === 'rerouted')?.actor
  const effective = (name: string) => (absent === name ? 'Reserve' : name)
  const points: Point[] = review
    ? [
        [effective('Builder'), 50, 15],
        [effective('Validator'), 50, 49],
        ['You', 50, 83],
      ]
    : [
        ...workers.map((name, i): Point => [name, 14 + 24 * i, 22]),
        ['Orchestrator', extra ? 42 : 50, 55],
        ['Context Layer', extra ? 55 : 50, 84],
        ...(extra ? [['Date validator', 80, 55] as Point] : []),
      ]
  const returning = review && failure?.kind === 'failed'
  const edges: Edge[] = review
    ? [
        [0, 1, returning ? 'repair' : 'handoff'],
        [1, 2, returning ? 'blocked' : 'approval'],
      ]
    : [
        [0, 4, 'handoff'],
        [1, 4, 'handoff'],
        [2, 4, 'handoff'],
        [3, 4, absent ? 'handoff' : 'standby'],
        [4, 5, 'evidence'],
        ...(extra ? [[6, 5, 'verify'] as Edge] : []),
      ]
  function status(name: string): [string, string, string] {
    const e = local.filter((b) => b.actor === name).at(-1)
    const fallback = roles[name][2]
    if (config)
      return [
        name === 'Reserve' ? 'Standby' : 'Ready',
        name === 'Reserve' ? grey : blue,
        name === 'Builder' && live.config === 'model' ? 'Match orders in parallel.' : fallback,
      ]
    if (
      review &&
      name === effective('Validator') &&
      !failure &&
      !local.some((b) => b.actor === name && b.chapter === 7)
    )
      return ['Waiting', grey, 'Awaiting the builder’s output.']
    if (name === 'You')
      return live.approved
        ? ['Approved', lime, handoff?.text || fallback]
        : live.rejected
          ? ['Returned', red, handoff?.text || fallback]
          : paused
            ? ['Waiting', orange, 'Approval required to release ' + layers[layer] + '.']
            : ['Pending', grey, fallback]
    if (name === 'Context Layer')
      return [ready ? 'Saved' : 'Waiting', ready ? lime : grey, ready ? 'Order evidence attached.' : fallback]
    if (name === effective('Validator') && review && failure?.kind === 'failed')
      return ['Failed', red, failure.text]
    if (name === effective('Validator') && review && failure?.kind === 'passed')
      return ['Passed', lime, failure.text]
    if (!e) return [name === 'Reserve' ? 'Standby' : 'Waiting', grey, fallback]
    const active = ['started', 'dispatch'].includes(e.kind)
    return [
      active ? 'Running' : e.kind === 'rerouted' ? 'Away' : e.kind === 'queued' ? 'Queued' : 'Done',
      active ? blue : e.kind === 'rerouted' || e.kind === 'queued' ? orange : lime,
      e.text,
    ]
  }
  function zoom(f: number) {
    move((v) => ({ ...v, z: Math.min(3, Math.max(0.6, v.z * f)) }))
  }
  function start(e: PointerEvent<HTMLDivElement>) {
    const agent = (e.target as HTMLElement).closest<HTMLElement>('[data-worker]')?.dataset.worker || ''
    if (e.button !== 0 || (!agent && (e.target as HTMLElement).closest('button'))) return
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, agent }
    if (!agent) e.currentTarget.setPointerCapture(e.pointerId)
  }
  function end(e: PointerEvent<HTMLDivElement>, cancel = false) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    drag.current = null
    const el = plane.current?.querySelector<HTMLElement>('[data-worker="' + d.agent + '"]')
    if (!el) return
    el.style.translate = ''
    if (cancel) return
    if (
      c === 5 &&
      canRoute &&
      actors.slice(1, 4).includes(d.agent) &&
      Math.hypot(e.clientX - d.x, e.clientY - d.y) > 45
    ) {
      choose('reroute-1-1', d.agent.toLowerCase(), false)
      ride('Reserve')
    } else {
      if (canRoute && c === 5 && actors.slice(1, 4).includes(d.agent))
        settle(el, (e.clientX - d.x) / view.z, (e.clientY - d.y) / view.z)
      focus(d.agent)
    }
  }
  function focus(name: string) {
    const next = selected === name ? '' : name
    if (next) setFlow(false)
    if (c === 5) ride(next || undefined)
    else {
      inspect({ name: next, config: live.config })
      if (review) explain(!!next)
    }
  }
  const inspectName = selected || (config && extra ? 'Date validator' : 'Builder')
  const resolve = live.events.filter((e) => e.actor === inspectName).slice(-3)
  const [state, color, note] = status(inspectName)
  const summary =
    review && selected
      ? status(selected)[2]
      : paused
        ? 'The validator signed off. Only you can release this layer.'
        : c === 4
          ? 'The order reader, builder and validator share one definition of revenue.'
          : failure?.kind === 'failed'
            ? failure.text
            : (handoff?.text ?? 'Waiting for a signed scope.')
  const slide = c === 4 || c === 7 ? 0 : ease((p - 0.8) / 0.2)
  const reveal = c === 5 || c === 8 ? 0 : 1 - ease(p / 0.13)
  const zoomTo = config ? Math.sin(Math.PI * clamp((p - 0.08) / 0.58)) : 0
  const pose =
    expanded || !(slide || reveal)
      ? {}
      : {
          transform:
            'perspective(1200px) translate3d(' +
            (reveal - slide) * 16 +
            '%,0,' +
            -110 * (slide + reveal) +
            'px) rotateY(' +
            (slide - reveal) * 14 +
            'deg)',
          opacity: 1 - slide - reveal,
        }
  const side = review || config || !!selected
  const nodes = points.map(([name, x, y]) => {
    const [badge, tint, action] = status(name)
    return { name, x, y, badge, tint, action }
  })
  const css: CSSProperties =
    view === home ? {} : { transform: 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.z + ')' }
  if (c === 9) {
    const gross = run.decisions.some((d) => d.prompt === 'revenue' && d.value === 'gross')
    const total = gross ? figures.orders : figures.net
    const accepted = live.events.some((e) => e.kind === 'accepted')
    return (
      <section className="wf wf-report" style={pose} aria-label="Atlas revenue report">
        <div className="wf-title">
          Revenue report <span className="wf-spacer" />
          <small>
            {accepted ? (
              <>
                <CircleCheck /> Accepted
              </>
            ) : (
              'Ready for review'
            )}
          </small>
        </div>
        <div className="wf-sheet">
          <span>Atlas Finance　/　Last month</span>
          <strong>{gross ? 'Gross' : 'Net'} revenue</strong>
          <button aria-label={'Trace ' + money(total)} disabled={!accepted} onClick={openTrace}>
            {money(total)}
            {accepted && <ArrowUpRight />}
          </button>
          {(
            [
              ['Orders', figures.orders],
              ['Billing', figures.billing],
              ['After returns', figures.net],
            ] as const
          ).map(([name, amount], i) => (
            <div className="wf-bar" key={name}>
              <span>{name}</span>
              <b>
                <i
                  style={{
                    transform: 'scaleX(' + (ease((p - 0.04 * i) / 0.32) * amount) / figures.orders + ')',
                    background: i === (gross ? 0 : 2) ? lime : '#bbbfca',
                  }}
                />
              </b>
              {money(amount)}
            </div>
          ))}
          <div className="wf-tally">
            <span>{gross ? 'Returns excluded' : 'Returns deducted'}</span>
            <b>{money(figures.orders - figures.net)}</b>
          </div>
          <div className="wf-checks">
            {live.events
              .filter((e) => e.chapter === 8 && e.kind === 'approved')
              .map((e) => (
                <span key={e.id}>
                  <Check /> {layers[e.layer]}
                </span>
              ))}
          </div>
        </div>
      </section>
    )
  }
  return (
    <section
      aria-label="Agent Fleet workflow"
      className={'wf' + (expanded ? ' wf-expand' : '')}
      style={pose}
      onKeyDown={(e) => {
        if (e.key === 'Escape') enlarge(false)
      }}
    >
      <div className="wf-title">
        Workflow <span className="wf-spacer" />
        <div className="wf-segment">
          <button className="wf-desktop" aria-pressed={!json} onClick={() => format(false)}>
            Flow
          </button>
          <button
            className="wf-small"
            aria-pressed={!json && (!side || flow)}
            onClick={() => {
              format(false)
              setFlow(true)
            }}
          >
            Flow
          </button>
          {side && (
            <button
              className="wf-small"
              aria-pressed={!json && !flow}
              onClick={() => {
                format(false)
                setFlow(false)
              }}
            >
              {review ? 'Checks' : 'Details'}
            </button>
          )}
          <button aria-pressed={json} onClick={() => format(true)}>
            JSON
          </button>
        </div>
        <button
          className="wf-ask"
          aria-label="Ask the orchestrator"
          aria-expanded={ask}
          onClick={() => explain(!ask)}
        >
          <Sparkles />
          <span>Ask the orchestrator</span>
        </button>
        <div className="wf-config">
          <Wrench /> Configurator <span>· platform agent</span>
        </div>
        <button
          aria-label={expanded ? 'Restore workflow' : 'Expand workflow'}
          onClick={() => enlarge(!expanded)}
        >
          {expanded ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      {ask && (
        <div className="wf-answer">
          <Sparkles />
          {summary}
          <button aria-label="Close response" onClick={() => explain(false)}>
            <X />
          </button>
        </div>
      )}
      {json ? (
        <pre tabIndex={0}>
          {JSON.stringify(
            {
              project: 'Atlas',
              agents: nodes.map(({ name, badge, action }) => ({
                agent: roles[name][0],
                status: badge,
                task: action,
              })),
              events: local,
            },
            null,
            2,
          )}
        </pre>
      ) : (
        <div
          className={
            'wf-surface' + (side ? ' wf-split' : '') + (review ? ' wf-review' : '') + (flow ? ' wf-flow' : '')
          }
        >
          <div
            className="wf-graph"
            tabIndex={0}
            aria-label="Workflow graph"
            role="group"
            onKeyDown={(e) => {
              const keys: Record<string, () => void> = {
                ArrowLeft: () => move({ ...view, x: view.x + 30 }),
                ArrowRight: () => move({ ...view, x: view.x - 30 }),
                ArrowDown: () => move({ ...view, y: view.y - 30 }),
                ArrowUp: () => move({ ...view, y: view.y + 30 }),
                '+': () => zoom(1.2),
                '=': () => zoom(1.2),
                '-': () => zoom(1 / 1.2),
                '0': () => move(home),
              }
              if (keys[e.key]) {
                e.preventDefault()
                keys[e.key]()
              }
            }}
            onPointerDown={start}
            onPointerMove={(e) => {
              const d = drag.current
              if (!d || d.id !== e.pointerId) return
              const dx = e.clientX - d.x,
                dy = e.clientY - d.y
              if (d.agent) {
                const el = plane.current?.querySelector<HTMLElement>('[data-worker="' + d.agent + '"]')
                if (el && canRoute && c === 5 && actors.slice(1, 4).includes(d.agent))
                  el.style.translate = dx / view.z + 'px ' + dy / view.z + 'px'
              } else {
                move((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))
                d.x = e.clientX
                d.y = e.clientY
              }
            }}
            onPointerUp={(e) => end(e)}
            onPointerCancel={(e) => end(e, true)}
          >
            <div className="wf-plane" ref={plane} style={css}>
              {edges.map(([a, b, kind]) => {
                const A = nodes[a],
                  B = nodes[b]
                const path = 'M' + A.x + ' 0 C' + A.x + ' 50 ' + B.x + ' 50 ' + B.x + ' 100'
                const active =
                  A.badge === 'Running' || (A.badge === 'Done' && !ready) || (A.badge === 'Passed' && c === 7)
                return (
                  <svg
                    key={a}
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    style={{
                      top: 'calc(' + A.y + '% + var(--node-h)/2)',
                      height: 'calc(' + (B.y - A.y) + '% - var(--node-h))',
                    }}
                  >
                    <path
                      d={path}
                      vectorEffect="non-scaling-stroke"
                      strokeWidth="1.35"
                      stroke={
                        kind === 'repair'
                          ? red
                          : kind === 'verify'
                            ? '#9062ef'
                            : kind === 'blocked'
                              ? '#ced3db'
                              : '#697992'
                      }
                      strokeDasharray={A.badge === 'Standby' || kind === 'blocked' ? '4 4' : undefined}
                    />
                    {(kind === 'repair' || (active && kind !== 'blocked')) && (
                      <path
                        d={path}
                        pathLength="100"
                        stroke={kind === 'repair' ? red : A.tint}
                        vectorEffect="non-scaling-stroke"
                        className="wf-pulse"
                        style={{ animationDirection: kind === 'repair' ? 'reverse' : 'normal' }}
                      />
                    )}
                  </svg>
                )
              })}
              {edges.map(([a, b, kind]) => (
                <span
                  key={a}
                  className="wf-edge"
                  data-connection={kind}
                  style={{
                    left: (nodes[a].x + nodes[b].x) / 2 + '%',
                    top: (nodes[a].y + nodes[b].y) / 2 + '%',
                  }}
                >
                  {kind}
                </span>
              ))}
              {nodes.map(({ name, x, y, badge, tint, action }) => (
                <button
                  key={name}
                  className="wf-node"
                  data-worker={name}
                  data-state={badge}
                  aria-label={name + ' · ' + badge}
                  aria-pressed={selected === name}
                  title={action}
                  style={
                    {
                      left: x + '%',
                      top: y + '%',
                      transform:
                        'translate(-50%,-50%)' +
                        (config && name === 'Builder' ? ' scale(' + (1 + zoomTo * 0.045) + ')' : ''),
                      '--status': tint,
                    } as CSSProperties
                  }
                  onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                  onClick={(e) => {
                    if (!e.detail) focus(name)
                  }}
                >
                  <b>
                    <i />
                    <span className="wf-slug">{roles[name][0]}</span>
                    <span className="wf-alias">
                      {name === 'Orchestrator'
                        ? 'Coordinator'
                        : name === 'Context Layer'
                          ? 'Context'
                          : name === 'Date validator'
                            ? 'Credits'
                            : name === 'You'
                              ? 'Approval'
                              : name}
                    </span>
                  </b>
                  <span>{roles[name][1]}</span>
                  <small>{action}</small>
                  <strong>
                    {badge === 'Failed' ? (
                      <CircleAlert />
                    ) : badge === 'Approved' || badge === 'Done' || badge === 'Passed' ? (
                      <CircleCheck />
                    ) : name === 'You' ? (
                      <UserRound />
                    ) : null}
                    {badge}
                  </strong>
                </button>
              ))}
            </div>
            {!review && (
              <div className="wf-arrange">
                <button onClick={() => move(home)}>
                  <LayoutGrid />
                  Arrange
                </button>
                {config && (
                  <button onClick={() => select(extra ? 'apply' : 'validator')}>
                    {extra ? <Minus /> : <Plus />}
                    {extra ? 'Remove' : 'Add agent'}
                  </button>
                )}
              </div>
            )}
            <div className="wf-zoom">
              <button aria-label="Zoom workflow in" onClick={() => zoom(1.25)}>
                <Plus />
              </button>
              <button aria-label="Zoom workflow out" onClick={() => zoom(0.8)}>
                <Minus />
              </button>
              <button aria-label="Fit workflow" onClick={() => move(home)}>
                <Scan />
              </button>
            </div>
            {!review && (
              <button className="wf-mini" aria-label="Reset workflow view" onClick={() => move(home)}>
                {nodes.map(({ name, x, y, tint }) => (
                  <i key={name} style={{ left: x + '%', top: y + '%', background: tint }} />
                ))}
              </button>
            )}
          </div>
          {side && (
            <aside className="wf-detail">
              {review ? (
                <Review {...actions} />
              ) : (
                <>
                  <div className="wf-row">
                    <b>{config ? 'Configurator' : 'Agent activity'}</b>
                    {!config && (
                      <button aria-label="Close agent details" onClick={() => focus(selected)}>
                        <X />
                      </button>
                    )}
                  </div>
                  <h2>{roles[inspectName][0]}</h2>
                  <span style={{ color }}>{state}</span>
                  {config ? (
                    <div className="wf-stack">
                      {[
                        ['Skill', note],
                        ['Tool', inspectName === 'Builder' ? 'Order reconciliation' : roles[inspectName][1]],
                        [
                          'Model',
                          live.config === 'model' && inspectName === 'Builder'
                            ? 'Parallel matching'
                            : 'Standard',
                        ],
                        ['Limit', 'Human approval at each layer'],
                      ].map(([title, text], i) => (
                        <div
                          key={title}
                          style={{
                            transform:
                              'translate3d(0,' +
                              (i - 1.5) * zoomTo * 8 +
                              'px,' +
                              zoomTo * (4 - i) * 10 +
                              'px)',
                          }}
                        >
                          <span>{title}</span>
                          {text}
                        </div>
                      ))}
                    </div>
                  ) : resolve.length ? (
                    resolve.map((e) => (
                      <p key={e.id}>
                        <span>
                          {e.tick} · {e.kind}
                        </span>
                        {e.text}
                      </p>
                    ))
                  ) : (
                    <p>{note}</p>
                  )}
                </>
              )}
            </aside>
          )}
        </div>
      )}
    </section>
  )
}
