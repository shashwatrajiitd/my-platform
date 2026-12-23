import { createElement, useRef, useState, type PointerEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Minus,
  Plus,
  Scan,
  X,
  RotateCcw,
  FileSignature,
  FolderOpen,
  Files,
  Settings2,
  Orbit,
  Layers,
  ShieldCheck,
  Hand,
  PackageCheck,
  Moon,
  GitCompare,
  MessageCircleQuestion,
} from 'lucide-react'
import type { Beat, Run } from './schema'
import { settings } from './content'
import { proposals, type Vote } from './outcomes'

const sites = [
  ['Signed SOW', 0, 0],
  ['Sources', 1, 0],
  ['BRD & PRD', 2, 0],
  ['Template', 2, 1],
  ['Agents', 1, 1],
  ['Build', 0, 1],
  ['Failed tests', 0, 2],
  ['Approvals', 1, 2],
  ['Delivery', 2, 2],
  ['Dream', 2, 3],
  ['Next run', 1, 3],
  ['Questions', 0, 3],
] as const
const neighbours = [
  ['Migration', 'Copy an archive and check the records before the switch.'],
  ['Support desk', 'Read a request, propose a reply and hand sensitive cases to a person.'],
  ['Nightly reporting', 'Reconcile the day, check totals and deliver the morning report.'],
]
const symbols = [
  FileSignature,
  FolderOpen,
  Files,
  Settings2,
  Orbit,
  Layers,
  ShieldCheck,
  Hand,
  PackageCheck,
  Moon,
  GitCompare,
  MessageCircleQuestion,
]
const blank = { x: 0, y: 0, z: 1 }
export function AtlasMap({
  run,
  second,
  votes,
  p,
  restart,
}: {
  run: Run
  second?: Run
  votes: Vote[]
  p: number
  restart: () => void
}) {
  const [view, move] = useState(blank)
  const [selected, pick] = useState(0)
  const [actor, focus] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const drag = useRef<{ x: number; y: number; id: number } | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  function pan(dx: number, dy: number) {
    move((v) => ({ ...v, x: v.x + dx, y: v.y + dy }))
  }
  function zoom(f: number) {
    move((v) => ({ ...v, z: Math.min(4, Math.max(0.36, v.z * f)) }))
  }
  function open(i: number) {
    focus('')
    pick(i)
    dialog.current?.showModal()
    if (dialog.current) dialog.current.scrollTop = 0
  }
  const list: Beat[] =
    selected === 10
      ? (second?.events ?? [])
      : run.events.filter((e) => {
          if (selected === 4) return !actor || e.actor === actor
          if (selected === 6)
            return ['failed', 'repaired', 'passed', 'learned'].includes(e.kind) && e.layer > 0
          if (selected === 7)
            return ['approved', 'rejected'].includes(e.kind) || (e.chapter === 8 && e.kind === 'handoff')
          if (selected === 11) return ['asked', 'answered'].includes(e.kind) || e.id === 'revenue'
          return e.chapter === selected + 1
        })
  function start(e: PointerEvent<HTMLDivElement>) {
    if ((e.target as Element).closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  const tasks = run.events.filter((e) => e.kind === 'done').length
  const decisions = run.decisions.length + votes.filter((v) => v !== null).length
  const pull = Math.max(0, 1 - p * 3)
  return (
    <>
      <div
        className="atl-map"
        tabIndex={0}
        role="group"
        aria-label="Atlas project map. Drag to pan, use arrows and plus or minus to zoom."
        ref={panel}
        onKeyDown={(e) => {
          const keys: Record<string, () => void> = {
            ArrowLeft: () => pan(40, 0),
            ArrowRight: () => pan(-40, 0),
            ArrowUp: () => pan(0, 40),
            ArrowDown: () => pan(0, -40),
            '+': () => zoom(1.25),
            '=': () => zoom(1.25),
            '-': () => zoom(0.8),
            '0': () => move(blank),
          }
          if (keys[e.key]) {
            e.preventDefault()
            keys[e.key]()
          }
        }}
        onPointerDown={start}
        onPointerMove={(e) => {
          if (drag.current?.id !== e.pointerId) return
          pan(e.clientX - drag.current.x, e.clientY - drag.current.y)
          drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onPointerUp={() => {
          drag.current = null
        }}
      >
        <div
          className="atl-plane"
          style={{
            transform:
              'translate(' +
              view.x +
              'px,' +
              view.y +
              'px) scale(' +
              view.z * (1 + pull * 0.4) +
              ') rotateX(' +
              pull * 45 +
              'deg)',
          }}
        >
          <svg viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">
            <path d="M50 50H250V150H50V250H250V350H150" fill="none" stroke="#62728d" strokeWidth="1.3" />
            <path
              d="M50 150V190Q100 190 120 150 M50 350H150M250 50H285V390H50V350M50 50V0M150 50V0M250 50V0"
              fill="none"
              stroke="#9971db"
              strokeDasharray="3 4"
            />
          </svg>
          {sites.map(([name, x, y], i) => (
            <button
              key={name}
              style={{ gridColumn: x + 1, gridRow: y + 1 }}
              onClick={() => open(i)}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) move(blank)
              }}
            >
              <span>
                {createElement(symbols[i], { size: 16 })}
                <small>{i === 11 ? 'Q' : String(i + 1).padStart(2, '0')}</small>
              </span>
              {name}
            </button>
          ))}
          <div className="atl-other">
            {neighbours.map(([name], i) => (
              <button key={name} onClick={() => open(i + 12)}>
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="atl-map-controls">
        <button className="circle" onClick={() => zoom(0.8)} aria-label="Zoom out">
          <Minus />
        </button>
        <button className="circle" onClick={() => zoom(1.25)} aria-label="Zoom in">
          <Plus />
        </button>
        <button className="circle" onClick={() => move(blank)} aria-label="Fit map">
          <Scan />
        </button>
        {[
          [ArrowLeft, 40, 0, 'left'],
          [ArrowUp, 0, 40, 'up'],
          [ArrowDown, 0, -40, 'down'],
          [ArrowRight, -40, 0, 'right'],
        ].map(([Icon, x, y, d]) => {
          const Symbol = Icon as typeof ArrowLeft
          return (
            <button
              className="circle"
              key={String(d)}
              aria-label={'Pan ' + d}
              onClick={() => pan(Number(x), Number(y))}
            >
              <Symbol />
            </button>
          )
        })}
      </div>
      <div className="atl-summary">
        <span className="mono">
          {tasks} agent tasks · {decisions} decisions
        </span>
        <div>{settings.credit}</div>
        <button className="pill" onClick={restart}>
          Start again <RotateCcw />
        </button>
      </div>
      <dialog className="atl-dialog" ref={dialog} aria-label="Map details">
        <div className="atl-line">
          <span className="mono">Simulated run · Atlas</span>
          <button className="circle" aria-label="Close details" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <h2>{sites[selected]?.[0] ?? neighbours[selected - 12]?.[0]}</h2>
        {selected >= 12 && <p>{neighbours[selected - 12][1]}</p>}
        {selected === 4 && (
          <div className="atl-actions">
            {[...new Set(run.events.map((e) => e.actor))].map((a) => (
              <button className="pill" aria-pressed={actor === a} key={a} onClick={() => focus(a)}>
                {a}
              </button>
            ))}
          </div>
        )}
        {selected === 9 &&
          proposals.map(([id, name, note], i) => (
            <p key={id}>
              <b>
                {name} · {votes[i] === null ? 'Pending' : votes[i] ? 'Approved' : 'Rejected'}
              </b>
              <br />
              {note}
            </p>
          ))}
        {selected === 10 && !second && <p>The next request is waiting for your three votes.</p>}
        {list.map((e) => (
          <p key={e.id}>
            <b>
              {e.tick} · {e.actor}
            </b>{' '}
            / {e.kind} · {e.text}
          </p>
        ))}
      </dialog>
    </>
  )
}
