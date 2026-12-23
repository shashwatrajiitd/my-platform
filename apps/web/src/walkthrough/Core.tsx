import { useState } from 'react'
import { ArrowRight, CornerUpLeft, RotateCcw } from 'lucide-react'
import { actors, changes, layers } from './content'
import { gateId, type Visit } from './timeline'
import { Hold } from './Hold'
import type { Live } from './contract'
import type { Run } from './schema'

export type Actions = {
  run: Run
  visit: Visit
  live: Live
  choose: (prompt: string, value: string, advance?: boolean) => void
  next: () => void
  ride: (actor?: string) => void
  stir: (index: number) => void
  replayCheck: () => void
  hold: (n: number) => void
}
export function Core({ run, live, visit, choose, next, ride, stir, hold, replayCheck }: Actions) {
  const [input, type] = useState('')
  const [reason, reasoning] = useState(false)
  const [pool, select] = useState(-1)
  const { chapter: c, layer } = visit
  const prompt = run.waiting
  const log = live.events.filter((e) => e.actor === live.focus && e.chapter === 5)
  const id = gateId(visit),
    current = prompt?.id === id
  const corrupt = 'corrupt-' + layer + '-' + visit.attempt
  const failed = live.events.slice(visit.start).find((e) => e.kind === 'failed')
  const validation = live.events.filter((e) => e.layer === layer && e.kind === 'passed').at(-1)
  const routed = run.decisions.find((d) => d.prompt === 'reroute-1-1')
  const latest = live.events.at(-1)
  const forward = (
    <button className="pill solid" onClick={next}>
      {c === 5 ? 'Follow the orders' : c === 6 ? 'Validate orders' : c === 7 ? 'Review handoff' : 'Continue'}
      <ArrowRight />
    </button>
  )
  if (c === 5)
    return (
      <>
        {prompt?.id === 'start' ? (
          <form
            className="atl-start"
            onSubmit={(e) => {
              e.preventDefault()
              if (input.trim().toLowerCase() === 'start') choose('start', 'start', false)
            }}
          >
            <input
              aria-label="Type Start"
              value={input}
              onChange={(e) => type(e.target.value)}
              placeholder="Type Start"
              autoComplete="off"
            />
            <button
              className="circle solid"
              aria-label="Start the fleet"
              type="button"
              onClick={() => choose('start', 'start', false)}
            >
              <ArrowRight />
            </button>
          </form>
        ) : (
          <>
            <div className="atl-note" role="status">
              {live.focus ? (
                <>
                  <strong>{live.focus} / live log</strong>
                  {log.slice(-2).map((e) => (
                    <div key={e.id}>
                      {e.kind} · {e.text}
                    </div>
                  ))}
                  {!log.length && 'Waiting for a task.'}
                </>
              ) : routed ? (
                'Reserve took over for the ' + routed.value + '.'
              ) : latest?.chapter === 5 ? (
                latest.text
              ) : (
                'Drag an agent away to reroute its work.'
              )}
            </div>
            <div className="atl-actions">
              {live.focus ? (
                <>
                  <button className="pill" onClick={() => ride()}>
                    Leave agent
                  </button>
                  {!routed && prompt?.id === 'gate-1-1' && actors.slice(1, 4).includes(live.focus) && (
                    <button
                      className="pill solid"
                      onClick={() => {
                        choose('reroute-1-1', live.focus!.toLowerCase(), false)
                        ride('Reserve')
                      }}
                    >
                      Reroute
                    </button>
                  )}
                </>
              ) : (
                forward
              )}
            </div>
          </>
        )}
      </>
    )
  if (c === 6)
    return (
      <>
        <div className="atl-tabs" aria-label="Inspect a layer">
          {layers.map((name, i) => (
            <button
              key={name}
              aria-label={'Inspect ' + name}
              aria-pressed={i === (pool < 0 ? layer : pool)}
              onClick={() => {
                stir(i)
                select(i)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="atl-note">
          {pool < 0
            ? latest?.chapter === 6
              ? latest.text
              : 'Choose a layer to see how the records change.'
            : changes[pool]}
        </div>
        {forward}
      </>
    )
  if (c === 7)
    return (
      <>
        <div className="atl-note" role="status">
          {failed && (
            <div className="atl-warn">
              {live.events.slice(visit.start).some((e) => e.kind === 'repaired') ? 'Fixed · ' : ''}
              {failed.text}
            </div>
          )}
          {latest?.kind === 'failed'
            ? 'The builder will reload the affected batch.'
            : (latest?.text ?? 'Compare the output with the source records.')}
        </div>
        <div className="atl-actions">
          <button className="pill" onClick={replayCheck}>
            <RotateCcw /> Replay check
          </button>
          {current && !run.decisions.some((d) => d.prompt === corrupt) && (
            <button
              className="pill"
              onClick={() => {
                choose(corrupt, 'date', false)
              }}
            >
              Drop bad date
            </button>
          )}
          {forward}
        </div>
        <a className="atl-link" href="/#agent-test">
          Inside an agent test ↗
        </a>
      </>
    )
  return (
    <>
      <div className="atl-glass">
        <span className="mono">
          {layers[layer]} · handoff {visit.attempt}
        </span>
        <div>{validation?.text ?? 'Waiting for independent validation.'}</div>
        <span className={current || live.waiting || live.rejected ? 'atl-warn' : 'atl-green'}>
          {current || live.waiting
            ? 'Waiting on a human'
            : live.rejected
              ? 'Returned for repair'
              : live.approved
                ? 'Approved'
                : 'Pending'}
        </span>
      </div>
      <div className="atl-actions">
        {current ? (
          reason ? (
            <>
              {prompt.options
                .filter(([value]) => value !== 'approve')
                .map(([value, label]) => (
                  <button key={value} className="pill" onClick={() => choose(id, value)}>
                    {label}
                  </button>
                ))}
              <button onClick={() => reasoning(false)}>Cancel</button>
            </>
          ) : (
            <>
              <Hold progress={hold} approve={() => choose(id, 'approve')} />
              <button className="pill" onClick={() => reasoning(true)}>
                Reject <CornerUpLeft />
              </button>
            </>
          )
        ) : (
          forward
        )}
      </div>
    </>
  )
}
