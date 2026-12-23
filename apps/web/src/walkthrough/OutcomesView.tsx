import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Undo2, X } from 'lucide-react'
import { amounts, money } from './content'
import { landmarks, proposals, provenance, type Vote } from './outcomes'
import type { Run } from './schema'
import type { Actions } from './Core'

export function Figures() {
  return (
    <div aria-label="Last month, three system totals" className="atl-figures">
      {amounts.map((value, i) => (
        <div key={value}>
          <small>{['Orders', 'Billing', 'Returns'][i]}</small>
          {value}
        </div>
      ))}
    </div>
  )
}

export function Delivery({
  run,
  live,
  choose,
  next,
  onTrace,
  open,
  closeTrace,
  showAccepted,
}: {
  showAccepted: () => void
  onTrace: (p: number) => void
  open: boolean
  closeTrace: () => void
} & Actions) {
  const [cursor, select] = useState(-1)
  useEffect(() => {
    if (open) select(0)
  }, [open])
  const [full, expand] = useState(false)
  const summary = landmarks(run)
  const graph = provenance(run)
  const stage = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (cursor < 0) return
    if (!stage.current?.open) stage.current?.showModal()
    onTrace((cursor + 1) / summary.length)
    if (cursor === summary.length - 1 || full) return
    const t = setTimeout(() => select(cursor + 1), 1200)
    return () => clearTimeout(t)
  }, [cursor, summary.length, full, onTrace])
  const done = live.events.some((e) => e.kind === 'accepted') ? run.result : undefined
  const key = summary[cursor]
  function close() {
    closeTrace()
    stage.current?.close()
    select(-1)
    expand(false)
    onTrace(0)
  }
  if (!done && run.result)
    return (
      <button className="pill solid" onClick={showAccepted}>
        View acceptance <ArrowRight />
      </button>
    )
  if (!done)
    return (
      <div className="atl-actions">
        <button className="pill solid" onClick={() => choose('publish', 'publish', false)}>
          Publish to Atlas <ArrowRight />
        </button>
      </div>
    )
  return (
    <>
      <div className="atl-green atl-note">Atlas accepted the result.</div>
      <div className="atl-actions">
        <button className="pill" onClick={() => select(0)}>
          Trace the number <Undo2 />
        </button>
        <button className="pill solid" onClick={next}>
          Dream <ArrowRight />
        </button>
      </div>
      <dialog ref={stage} className="atl-dialog" aria-label="Trace to the signed clause" onCancel={close}>
        <div className="atl-line">
          <span className="mono">Simulated run · {money(done)}</span>
          <button className="circle" onClick={close} aria-label="Close trace">
            <X />
          </button>
        </div>
        <h2>Where it came from</h2>
        <ol className="atl-proof">
          {summary.map((e, i) => (
            <li key={e.id}>
              <button
                aria-current={i === cursor ? 'step' : undefined}
                onClick={() => {
                  expand(true)
                  select(i)
                }}
              >
                {e.kind === 'answered' ? 'Revenue, gross or net of returns? ' : ''}
                {e.text}
              </button>
            </li>
          ))}
        </ol>
        <details onToggle={(e) => expand(e.currentTarget.open)}>
          <summary>All {graph.length} linked events</summary>
          {graph.map((e) => (
            <p key={e.id}>
              <b>
                {e.tick} · {e.actor}
              </b>{' '}
              / {e.kind} · {e.text}
            </p>
          ))}
        </details>
        <span className="sr-only" aria-live="polite">
          {key?.text}
        </span>
      </dialog>
    </>
  )
}

export function Dream({
  run,
  votes,
  vote,
  next,
}: {
  run: Run
  votes: Vote[]
  vote: (i: number, v: Vote) => void
  next: () => void
}) {
  const pending = votes.indexOf(null)
  const clue = [
    run.events.find((e) => e.kind === 'failed' && e.layer === 2)?.text,
    run.events.find((e) => e.kind === 'rejected')?.text ||
      run.events.find((e) => e.task?.startsWith('notes-') && e.kind === 'done')?.text,
    run.events.find((e) => e.kind === 'answered')?.text,
  ]
  return (
    <>
      {pending < 0 ? (
        <div className="atl-actions">
          <button className="pill solid" onClick={next}>
            Run it again <ArrowRight />
          </button>
          <button className="pill" onClick={() => vote(0, null)}>
            Review votes
          </button>
        </div>
      ) : (
        <div className="atl-glass atl-proposal">
          <div className="mono">
            <em>0{pending + 1} / 03</em> · {proposals[pending][1]}
          </div>
          <div>{proposals[pending][2]}</div>
          <small>Evidence · {clue[pending]}</small>
          <div className="atl-actions">
            <button className="pill solid" onClick={() => vote(pending, true)}>
              Approve <Check />
            </button>
            <button className="pill" onClick={() => vote(pending, false)}>
              Reject <X />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
export function Race({ run, second, p, next }: { run: Run; second: Run; p: number; next: () => void }) {
  const time = Math.floor(Math.min(1, p / 0.74) * Math.max(run.ticks, second.ticks))
  const fault = second.events.find((e) => e.kind === 'failed' || e.kind === 'preflight')!
  const seen = time >= fault.tick
  return (
    <>
      <div className="atl-race" aria-label="Run comparison">
        {[run, second].map((r, i) => {
          const event = r.events.filter((e) => e.tick <= time).at(-1)
          return (
            <div key={i}>
              <strong>{i ? 'This run' : 'First run'}</strong> · {Math.min(time, r.ticks)} ticks <br />
              {event?.kind === 'accepted' ? 'Accepted' : (event?.text ?? 'Ready')}
            </div>
          )
        })}
      </div>
      {seen && (
        <p className="atl-note">
          {fault.kind === 'preflight'
            ? 'The approved check caught the gap before validation.'
            : 'The same 18 orders were missing again.'}
        </p>
      )}
      <button className="pill solid" onClick={next}>
        Open the map <ArrowRight />
      </button>
    </>
  )
}
