import { useState, useRef, useEffect } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import dynamic from 'next/dynamic'
import { ControlTarget } from '../math/shared'
import { number } from '../math/chapters'
import { Formula } from '../math/Formula'
import { Source } from './Guide'
import { studies } from './studies'
const Fluid = dynamic(() => import('../math/SketchFlow'), { ssr: false })
function Table({ id, paused }: { id: number; paused: boolean }) {
  const [name, description, label, initial, min, max, step, options, equation, source] = studies[id - 1]
  const [value, change] = useState(initial),
    [choice, pick] = useState(0),
    [seed, reset] = useState(0)
  const [target, place] = useState<HTMLDivElement | null>(null)
  const ref = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLDivElement>(null)
  const state = useRef({ value, choice, paused })
  state.current = { value, choice, paused }
  const fluid = id === 3 && choice === 1
  useEffect(() => {
    if (fluid) return
    let alive = true,
      stop: (() => void) | undefined
    const renderer = [2, 3, 6, 10, 11, 13, 14].includes(id)
      ? import('./physicalModels')
      : import('./experiments')
    renderer.then((mod) => {
      if (alive) stop = mod.render(ref.current!, caption.current!, id, () => state.current)
    })
    return () => {
      alive = false
      stop?.()
    }
  }, [id, fluid, seed])
  const link = (by: number) => '#laboratory/' + (((id - 1 + by + studies.length) % studies.length) + 1)
  return (
    <div
      className="mx-art mx-sketch ph-study"
      style={{ '--aside': 'clamp(325px,29vw,460px)' } as React.CSSProperties}
    >
      <div className="mx-band">
        <div>
          <p className="math-kicker">
            Laboratory / {number(id - 1)} of {studies.length}
          </p>
          <h1>{name}</h1>
        </div>
        <div className="mx-arrows">
          <a className="math-icon" href={link(-1)} aria-label="Previous experiment">
            <ArrowLeft />
          </a>
          <a className="math-icon" href={link(1)} aria-label="Next experiment">
            <ArrowRight />
          </a>
        </div>
      </div>
      <div className="mx-stage">
        <div className="math-view">
          {fluid ? (
            <ControlTarget.Provider value={target}>
              <Fluid id={7} paused={paused} />
            </ControlTarget.Provider>
          ) : (
            <>
              <canvas className="math-canvas" ref={ref} aria-label={name} />
              <div className="math-caption" ref={caption} />
            </>
          )}
        </div>
        <aside className="mx-panel">
          <div className="math-controls">
            <label>
              Choose an experiment
              <select
                aria-label="Choose an experiment"
                value={id}
                onChange={(e) => (location.hash = 'laboratory/' + e.target.value)}
              >
                {studies.map(([title], k) => (
                  <option key={title} value={k + 1}>
                    {number(k)} · {title}
                  </option>
                ))}
              </select>
            </label>
            <div className="math-row">
              {options.map((o, k) => (
                <button key={o} aria-pressed={k === choice} onClick={() => pick(k)}>
                  {o}
                </button>
              ))}
            </div>
            {!fluid && (
              <>
                <label>
                  {label} · {value}
                  <input
                    type="range"
                    aria-label={label}
                    value={value}
                    onChange={(e) => change(+e.target.value)}
                    min={min}
                    max={max}
                    step={step}
                  />
                </label>
                <button onClick={() => reset((n) => n + 1)}>
                  {id === 1
                    ? 'Sample new pairs'
                    : id === 8
                      ? 'Restart gas'
                      : id === 4 || id === 15
                        ? 'Scatter grains'
                        : 'Restart experiment'}
                </button>
              </>
            )}
          </div>
          <div className="math-controls mx-study" ref={place} />
          <p className="ph-text">{description}</p>
          <Formula source={equation} />
          {source && <Source href={source[1]}>{source[0]}</Source>}
        </aside>
      </div>
    </div>
  )
}
export default function Laboratory({ paused }: { paused: boolean }) {
  const [id, open] = useState(1)
  useEffect(() => {
    function sync() {
      const n = Number(location.hash.split('/')[1])
      open(Number.isInteger(n) && n >= 1 && n <= studies.length ? n : 1)
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  return <Table id={id} key={id} paused={paused} />
}
