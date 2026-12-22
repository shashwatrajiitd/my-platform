import { useEffect, useRef, useState } from 'react'
import { Controls } from './shared'
import { renderSketch, rules } from './flowSketches'
import { transport } from './flowTransport'

type Props = { id: number; paused: boolean }

function Sketch({ id, paused }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLSpanElement>(null)
  const [version, reset] = useState(0),
    [choice, select] = useState(0),
    [level, move] = useState(0.5)
  const [rate, change] = useState(id === 7 ? 2.5 : id === 8 ? 10 : id === 10 ? 0.72 : 0.32)
  const [automatic, animate] = useState(true)
  const slider = useRef<HTMLInputElement>(null)
  const settings = {
    paused,
    level,
    choice,
    rate,
    automatic,
    version,
    reflect: (value: number) => {
      if (slider.current) slider.current.value = String(value)
    },
  }
  const state = useRef(settings)
  state.current = settings
  useEffect(() => {
    const el = canvas.current!,
      label = caption.current!
    if (id === 10) return transport(el, label, () => state.current)
    return renderSketch(id, el, label, () => state.current)
  }, [id])
  const label =
    id === 7
      ? 'Drag to stir two colors of fluid'
      : id === 8
        ? 'Paint live cells on the grid'
        : id === 10
          ? 'Optimal transport from disk to annulus'
          : 'Nonlinear features separate two rings'
  return (
    <>
      <canvas
        ref={canvas}
        style={
          id === 7 || id === 8
            ? {
                maskImage:
                  'linear-gradient(to bottom,transparent 0%,#0002 10%,black 24%,black 81%,transparent 100%)',
              }
            : undefined
        }
        className="math-canvas"
        aria-label={label}
      />
      <div className="math-caption">
        <span ref={caption} />
      </div>
      <Controls>
        {id === 7 && (
          <>
            <label>
              Jet strength · {rate.toFixed(1)}
              <input
                type="range"
                min=".2"
                max="6"
                step=".1"
                value={rate}
                onChange={(e) => change(+e.target.value)}
              />
            </label>
            <button onClick={() => reset((n) => n + 1)}>Clear dye</button>
            <small>
              Drag through the fluid to stir the two dyes. Each step transports color along the velocity field
              and solves for pressure to reduce compression.
            </small>
          </>
        )}
        {id === 8 && (
          <>
            <label>
              Rule
              <select value={choice} onChange={(e) => select(+e.target.value)}>
                {rules.map((r, i) => (
                  <option key={r.name} value={i}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Generations per second · {rate}
              <input type="range" min="1" max="20" value={rate} onChange={(e) => change(+e.target.value)} />
            </label>
            <div className="math-row">
              <button onClick={() => reset((n) => n + 1)}>Randomize</button>
              {paused && <button onClick={() => move((x) => x + 1)}>Step</button>}
            </div>
            <small>
              Drag to paint live cells. Each cell counts its eight neighbors.{' '}
              {choice === 2
                ? 'Two neighbors give birth to a new cell. All existing cells die.'
                : 'A cell survives with two or three neighbors. A vacant cell comes alive with ' +
                  (choice === 0 ? 'three.' : 'three or six.')}
            </small>
          </>
        )}
        {id === 10 && (
          <>
            <label>
              Inner radius · {rate.toFixed(2)}
              <input
                type="range"
                min=".1"
                max=".88"
                step=".01"
                value={rate}
                onChange={(e) => change(+e.target.value)}
              />
            </label>
            <small>
              Each particle keeps its angle. A point at radius r moves to √(a² + (1 − a²)r²), where a is the
              hole radius. Matching enclosed area in order minimizes total squared travel.
            </small>
          </>
        )}
        {id === 11 && (
          <>
            <label>
              Decision threshold · {rate.toFixed(2)}
              <input
                type="range"
                min=".04"
                max="1.5"
                step=".01"
                value={rate}
                onChange={(e) => change(+e.target.value)}
              />
            </label>
            <small>
              Four tanh neurons fold two concentric classes into a new feature space. The white decision
              boundary straightens into a line. White outlines mark mistakes.
            </small>
          </>
        )}
        {(id === 10 || id === 11) && (
          <>
            <label>
              {id === 10 ? 'Transport' : 'Embedding'} · {automatic ? 'Auto' : Math.round(100 * level) + '%'}
              <input
                ref={slider}
                type="range"
                min="0"
                max="1"
                step=".01"
                value={level}
                onChange={(e) => {
                  animate(false)
                  move(+e.target.value)
                }}
              />
            </label>
            <button
              aria-pressed={automatic}
              onClick={() => {
                if (automatic && slider.current) move(+slider.current.value)
                animate((v) => !v)
              }}
            >
              Auto sweep
            </button>
          </>
        )}
      </Controls>
    </>
  )
}

export default function SketchFlow(props: Props) {
  if (![7, 8, 10, 11].includes(props.id)) return null
  return <Sketch key={props.id} {...props} />
}
