import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  Maximize,
  Download,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import type { createField, Settings } from './field'

const forms = ['Neural Knot', 'Phase Loop', 'Orbital Bloom']
const defaults = { speed: 1, zoom: 1, spread: 1, suspended: false, hue: 0, reset: 0 }
type Controls = { index: number; select: (i: number) => void }

function Sculpture({
  index,
  settings,
  fallback,
  studio,
}: {
  studio?: React.MutableRefObject<ReturnType<typeof createField> | undefined>
  index: number
  settings: Settings
  fallback?: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const cursor = useRef<HTMLSpanElement>(null)
  const field = useRef<ReturnType<typeof createField>>()
  const current = useRef({ index, settings, fallback })
  useEffect(() => {
    if (index !== current.current.index) field.current?.select(index)
    current.current = { index, settings, fallback }
    field.current?.configure(settings)
  }, [index, settings, fallback])
  useEffect(() => {
    let active = true
    if (
      !canvas.current?.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' })
    ) {
      current.current.fallback?.()
      return
    }
    import('./field')
      .then(({ createField }) => {
        if (active && canvas.current) {
          field.current = createField(canvas.current, current.current.index)
          field.current.configure(current.current.settings)
          if (studio) studio.current = field.current
        }
      })
      .catch(() => current.current.fallback?.())
    return () => {
      active = false
      field.current?.destroy()
    }
  }, [studio])
  return (
    <div className="sculpture">
      <canvas
        ref={canvas}
        tabIndex={studio ? 0 : undefined}
        onKeyDown={(e) => {
          const offsets: Record<string, [number, number]> = {
            ArrowDown: [0.25, 0],
            ArrowUp: [-0.25, 0],
            ArrowLeft: [0, -0.25],
            ArrowRight: [0, 0.25],
          }
          if (offsets[e.key]) {
            e.preventDefault()
            field.current?.rotate(...offsets[e.key])
          }
        }}
        aria-label={
          forms[index] +
          ', a particle sculpture. Drag to rotate.' +
          (studio ? ' Use arrow keys for keyboard rotation.' : '')
        }
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          cursor.current!.style.transform =
            'translate(' + (e.clientX - rect.left) + 'px,' + (e.clientY - rect.top) + 'px)'
        }}
      />
      <div className="poster" style={{ backgroundImage: 'url(/scenes/' + index + '.webp)' }} />
      <span ref={cursor} className="drag mono">
        Drag
      </span>
    </div>
  )
}

function Forms({ index, select, studio }: Controls & { studio?: () => void }) {
  return (
    <div className="forms">
      <div className="mono caption" aria-live="polite" key={index}>
        <span>Fig. 0{index + 1}</span> <b />
        {forms[index]}
      </div>
      <button className="circle" aria-label="Previous sculpture" onClick={() => select((index + 2) % 3)}>
        <ArrowLeft />
      </button>
      <button className="circle" aria-label="Next sculpture" onClick={() => select((index + 1) % 3)}>
        <ArrowRight />
      </button>
      {studio && (
        <button
          className="circle expand"
          aria-label="Open sculpture studio"
          title="Open sculpture studio"
          onClick={studio}
        >
          <Maximize />
        </button>
      )}
    </div>
  )
}

export function Studio({ index, select }: Controls) {
  const [settings, set] = useState(defaults)
  const field = useRef<ReturnType<typeof createField>>()
  const [fallback, showFallback] = useState(false)
  return (
    <section className="studio">
      <Sculpture index={index} studio={field} settings={settings} fallback={() => showFallback(true)} />
      <Forms index={index} select={select} />
      {fallback ? (
        <p className="mono">Static view · Enable WebGL for live controls</p>
      ) : (
        <div className="studio-panel">
          <div className="palette">
            {['Ember', 'Glacier', 'Jade', 'Silver'].map((name, hue) => (
              <button
                key={name}
                title={name}
                aria-label={name}
                aria-pressed={hue === settings.hue}
                onClick={() => set({ ...settings, hue })}
              />
            ))}
            <button
              className="circle"
              aria-label="Save artwork"
              title="Save PNG"
              onClick={() => field.current?.save(forms[index])}
            >
              <Download />
            </button>
          </div>
          <div className="studio-controls">
            {(['speed', 'spread', 'zoom'] as const).map((key) => (
              <label className="mono" key={key}>
                {key}
                <input
                  type="range"
                  min={key === 'zoom' ? 0.7 : 0}
                  max={key === 'zoom' ? 1.6 : 2.5}
                  step=".05"
                  value={settings[key]}
                  onChange={(e) => set({ ...settings, [key]: Number(e.target.value) })}
                />
              </label>
            ))}
            <button
              className="circle"
              aria-label="Reset sculpture"
              onClick={() => set({ ...defaults, reset: settings.reset + 1 })}
            >
              <RotateCcw />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

export default function Hero({
  ask,
  studio,
  index,
  select,
  suspended,
}: Controls & { ask: () => void; studio: () => void; suspended: boolean }) {
  return (
    <section id="home" className="hero" aria-label="Introduction">
      <Sculpture index={index} settings={{ ...defaults, suspended }} />
      <div className="intro">
        <p className="mono eyebrow">
          <i /> AI Engineer
        </p>
        <h1>
          <span>Shashwat</span>{' '}
          <span>
            Raj<em>.</em>
          </span>
        </h1>
        <p className="lede">
          I build AI agents, evaluation systems, and the infrastructure that brings them to production.
        </p>
        <div className="actions">
          <a href="#work" className="pill solid">
            Explore work <ArrowDownRight />
          </a>
          <button className="pill" onClick={ask}>
            <Sparkles className="accent" /> Ask AI
          </button>
        </div>
      </div>
      <div className="hero-bottom">
        <a href="#work" className="mono scroll">
          <ArrowDown size={16} /> Scroll to explore
        </a>
        <Forms index={index} select={select} studio={studio} />
      </div>
    </section>
  )
}
