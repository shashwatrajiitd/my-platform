import { useEffect, useState, type ComponentType, type RefObject } from 'react'
import { Camera, Check, Globe, ListChecks, MousePointer2, Pause, Play } from 'lucide-react'
import { checks, targetUrl } from './testReport'
import type { Motion } from './useStory'

type Frame = { t: number }

// Each scene can play while the reader rests, or scrub ahead on a fast scroll.
// Only the active, visible shot ticks. A completed shot has no ongoing timer.
export function Shot({
  motion,
  duration,
  scrub,
  render: Screen,
}: {
  motion: Motion
  duration: number
  scrub: RefObject<number>
  render: ComponentType<Frame>
}) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (motion !== 'animate') return
    let last = performance.now()
    let time = 0
    let request: number
    function tick(now: number) {
      time = Math.max(time + now - last, (scrub.current ?? 0) * duration)
      last = now
      setElapsed(Math.min(time, duration))
      if (time < duration) request = requestAnimationFrame(tick)
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [duration, motion, scrub])
  return <Screen t={motion === 'still' ? duration : elapsed} />
}

function Typed({ value, elapsed, speed }: { value: string; elapsed: number; speed: number }) {
  const letters = Math.max(0, Math.floor(elapsed / speed))
  return (
    <span className="test-typed">
      <span className="test-alt">{value}</span>
      <span aria-hidden="true">
        {value.slice(0, letters)}
        {elapsed >= 0 && letters <= value.length + 3 && <i />}
      </span>
    </span>
  )
}

// Keep each author's color and silhouette through the handoff.
function Agent({ index }: { index: number }) {
  return (
    <svg className="test-avatar" data-agent={index} viewBox="0 0 40 40" aria-hidden="true">
      {Array.from({ length: index ? 6 : 9 }, (_, i) => (
        <ellipse
          key={i}
          cx="20"
          cy="20"
          rx={index ? 8 : 4.5}
          ry="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          transform={`rotate(${i * (index ? 30 : 20)} 20 20)`}
        />
      ))}
    </svg>
  )
}

export function Scenarios({ t }: Frame) {
  return (
    <div className="test-lines">
      {checks.map(({ scenario }, i) => {
        const elapsed = t - 180 - i * 840
        return (
          <div key={scenario}>
            <Agent index={i} />
            <div>
              <span className="test-label">Agent 0{i + 1}</span>
              <Typed value={scenario} elapsed={elapsed} speed={62} />
            </div>
            {elapsed > (scenario.length + 3) * 62 && <Check />}
          </div>
        )
      })}
    </div>
  )
}

export function Target({ t }: Frame) {
  return (
    <div className="test-target">
      <div className="test-handoff">
        <div>
          <Agent index={0} />
          <Agent index={1} />
        </div>
        <svg viewBox="0 0 100 42" fill="none" aria-hidden="true">
          {['M0 3C45 3 43 21 68 21H100', 'M0 39C45 39 43 21 68 21H100'].map((d, i) => (
            <g key={d} stroke={i ? '#ffd493' : '#ff7a40'} strokeWidth="1.8">
              <path d={d} opacity=".35" />
              <path
                d={d}
                pathLength="1"
                strokeDasharray=".2 1.2"
                strokeDashoffset={0.2 - Math.min(1, Math.max(0, t - i * 260) / 1100) * 1.2}
              />
            </g>
          ))}
        </svg>
        <span>
          <ListChecks /> {t < 1300 ? 'Receiving tests…' : '2 scenarios received'}
        </span>
      </div>
      <span className="test-label">Target URL</span>
      <div className="test-address">
        <Globe />
        <Typed value={targetUrl} elapsed={t - 980} speed={48} />
        {t >= 2570 && <Check />}
      </div>
    </div>
  )
}

function Atlas({ progress, state }: { progress: number; state: string }) {
  return (
    <div className="test-atlas">
      <div className="test-status">
        <b>Atlas</b>
        <span>{state}</span>
        <strong>{progress}%</strong>
      </div>
      <div className="test-track">
        <div style={{ width: progress + '%' }} />
      </div>
      <div className="test-controls" data-paused={state === 'Paused'}>
        <span>
          <Pause fill="currentColor" /> Pause
        </span>
        <span>
          <Play fill="currentColor" /> Resume
        </span>
      </div>
    </div>
  )
}

// Cursor positions are percentages of the browser viewport. The two clicks
// coincide with the counter stopping and starting again.
const moves = [
  [0, 79, 3],
  [900, 79, 3],
  [1400, 47, 29],
  [2070, 22, 81],
  [2550, 22, 81],
  [3200, 79, 18],
  [3650, 79, 18],
  [4290, 70, 81],
  [4730, 70, 81],
  [5570, 51, 34],
]

function position(t: number) {
  const i = moves.findIndex(([time]) => time > t)
  if (i === -1) return { left: '51%', top: '34%' }
  const [end, x, y] = moves[i]
  const [start, x0, y0] = moves[i - 1]
  const u = (t - start) / (end - start)
  const ease = u * u * (3 - 2 * u)
  return { left: x0 + (x - x0) * ease + '%', top: y0 + (y - y0) * ease + '%' }
}

export function BrowserRun({ t }: Frame) {
  const paused = t >= 2300 && t < 4500
  const [pause, resume] = checks
  const state = t < 2300 ? 'Running' : paused ? pause.state : resume.state
  const progress =
    30 +
    (pause.progress - 30) * Math.min(1, Math.max(0, t - 750) / 1550) +
    ((resume.progress - pause.progress) * Math.max(0, t - 4500)) / 1700
  const click = Math.min(Math.abs(t - 2300), Math.abs(t - 4500)) < 130
  return (
    <div className="test-browser">
      <div className="test-alt">The browser agent pauses Atlas at 42% and resumes the run to 68%.</div>
      {t < 600 && <div className="test-opening">Opening Atlas…</div>}
      <div className="test-viewport" data-ready={t >= 600} aria-hidden="true">
        <Atlas state={state} progress={Math.floor(progress)} />
        <div className="test-pointer" style={position(t)} data-click={click} data-show={t >= 800}>
          <MousePointer2 fill="currentColor" />
          <span>Agent</span>
        </div>
      </div>
    </div>
  )
}

export function Verification({ t }: Frame) {
  return (
    <div className="test-review">
      <div className="test-frames">
        {checks.map(({ name, state, progress }, i) => (
          <div key={name} data-captured={t >= 350 + 850 * i} data-review={t >= 1900 + 880 * i}>
            <span>
              <Camera /> {name}.png
            </span>
            <Atlas state={state} progress={progress} />
          </div>
        ))}
      </div>
      <table className="test-checks">
        <thead>
          <tr>
            <th>Test</th>
            <th>Expected</th>
            <th>Observed</th>
          </tr>
        </thead>
        <tbody>
          {checks.map(({ name, expected, progress }, i) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{expected}</td>
              <td>
                {t < 1900 + 880 * i ? '…' : `42% → ${progress}%`}{' '}
                {t >= 2450 + 880 * i && <Check aria-label="Passed" />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Report({ t }: Frame) {
  const count = Math.min(checks.length, Math.floor(t / 620))
  return (
    <div className="test-summary">
      <div className="test-gauge" aria-hidden="true">
        <svg viewBox="0 0 100 100" fill="none">
          <circle cx="50" cy="50" r="45" stroke="#ffffff19" strokeWidth="6" />
          <circle
            cx="50"
            cy="50"
            r="45"
            stroke="currentColor"
            strokeWidth="6"
            pathLength="1"
            strokeLinecap="round"
            strokeDasharray="1"
            strokeDashoffset={Math.max(0, 1 - t / 1240)}
          />
        </svg>
        {count}/{checks.length}
      </div>
      <div>
        <span className="test-label">Atlas · QA-042</span>
        <strong>{count < checks.length ? 'Generating…' : 'All tests passed'}</strong>
        <p>{count} passed · 0 failed</p>
      </div>
    </div>
  )
}
