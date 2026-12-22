'use client'

import { useEffect, useRef, useState } from 'react'
import { Controls, type ChapterProps } from './shared'
import { startGL, drawCPU, type View } from './infinityRenderer'

const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
const initial: View = {
  set: 'Mandelbrot',
  palette: 0,
  count: 240,
  power: 8,
  destination: 0,
  depth: 0,
  julia: [-0.8, 0.156],
  angles: [2, 0.27],
  flight: 0,
  bulb: 0,
  transition: 1,
}
const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t))
const multiplier = (depth: number) =>
  depth < 14 ? Math.round(2 ** depth).toLocaleString('en-US') + '×' : '2^' + depth.toFixed(1) + '×'
const planes = ['Mandelbrot', 'Julia', 'Mandelbulb'] as const

function tour(t: number): View {
  const loop = t % 43
  const v: View = { ...initial, destination: Math.floor(t / 43) % 3 }
  if (loop < 22) {
    v.depth = 33 * ease((loop - 1.6) / 19)
    v.count = Math.round(168 + v.depth * 15)
    v.bulb = ease((loop - 20.6) / 1.4)
  } else if (loop < 35) {
    const d = loop - 22
    v.set = 'Mandelbulb'
    v.bulb = 1
    v.count = 12
    v.angles = [2 + 0.27 * d, 0.27 + 0.42 * Math.sin(d * 0.42)]
    v.flight = 0.95 * ease((d - 1) / 6) * (1 - ease((d - 9) / 3.5))
    v.transition = 1 - ease((d - 12.4) / 0.6)
  } else {
    v.set = 'Julia'
    const d = loop - 35
    v.julia = [-0.776 + 0.042 * Math.sin(d * 0.86), 0.156 + 0.055 * Math.sin(d * 1.32)]
    v.transition = ease(d / 0.6) * (1 - ease((d - 7.4) / 0.6))
  }
  if (loop < 0.6 && t >= 43) v.transition = ease(loop / 0.6)
  return v
}

export default function Chapter({ mode, paused }: ChapterProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLSpanElement>(null)
  const [fallback, software] = useState(false)
  const [held, hold] = useState(false)
  const [options, choose] = useState(initial)
  const state = useRef({ mode, paused, options })
  state.current = { mode, paused, options }
  const camera = useRef<View>(initial)
  const manual = useRef(false)
  const redraw = useRef(true)
  useEffect(() => {
    manual.current = false
    hold(false)
    redraw.current = true
  }, [mode])
  useEffect(() => {
    redraw.current = true
  }, [paused, options])
  useEffect(() => {
    const c = canvas.current!
    const gpu = fallback ? null : startGL(c)
    if (!gpu && !fallback) {
      software(true)
      return
    }
    const cpu = fallback ? c.getContext('2d') : null
    const lost = (e: Event) => {
      e.preventDefault()
      software(true)
    }
    c.addEventListener('webglcontextlost', lost)
    let t = 0,
      last = 0,
      frame = 0,
      quality = 1,
      first = true
    let view = initial
    function update(patch: Partial<View>) {
      const exploring = state.current.mode === 'explore'
      const base = exploring ? state.current.options : camera.current
      const next = { ...base, transition: 1, ...patch }
      next.bulb = next.set === 'Mandelbulb' ? 1 : 0
      manual.current = true
      if (!exploring) hold(true)
      camera.current = next
      if (exploring) {
        state.current.options = next
        choose(next)
      }
      redraw.current = true
    }
    function zoom(by: number) {
      const v = state.current.mode === 'explore' ? state.current.options : camera.current
      if (v.set === 'Mandelbulb') update({ flight: clamp(v.flight + by * 0.085) })
      else {
        const depth = clamp(v.depth + by, 0, v.set === 'Julia' ? 6 : 54)
        update({
          depth,
          count: v.set === 'Julia' ? v.count : Math.max(v.count, Math.round(168 + depth * 15)),
        })
      }
    }
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      zoom(clamp(e.deltaY * (e.deltaMode ? 15 : 1) * 0.009, -3, 3))
    }
    c.addEventListener('wheel', wheel, { passive: false })
    let x = 0,
      y = 0
    c.onpointerdown = (e) => {
      x = e.clientX
      y = e.clientY
      c.setPointerCapture(e.pointerId)
    }
    c.onpointermove = (e) => {
      const v = state.current.mode === 'explore' ? state.current.options : camera.current
      if (v.set === 'Julia' && state.current.mode === 'explore') {
        const r = c.getBoundingClientRect()
        update({
          julia: [
            clamp((e.clientX - r.x) / r.width) * 2.6 - 1.8,
            1.1 - clamp((e.clientY - r.y) / r.height) * 2.2,
          ],
        })
      } else if (c.hasPointerCapture(e.pointerId)) {
        if (v.set === 'Mandelbulb')
          update({
            angles: [
              v.angles[0] - (e.clientX - x) * 0.009,
              clamp(v.angles[1] + (e.clientY - y) * 0.009, -1.49, 1.49),
            ],
          })
        else zoom((y - e.clientY) * 0.026)
        x = e.clientX
        y = e.clientY
      }
    }
    let priorW = 0,
      priorH = 0
    function render(now: number) {
      frame = requestAnimationFrame(render)
      const { paused, mode, options } = state.current
      const w = c.clientWidth,
        h = c.clientHeight
      if (document.hidden || !h || !w) {
        last = 0
        return
      }
      const dirty = first || redraw.current || priorW !== w || priorH !== h
      const frozen =
        paused ||
        (manual.current && mode !== 'explore') ||
        (!gpu && mode === 'explore' && (options.set !== 'Mandelbulb' || manual.current))
      const raw = last ? (now - last) / 1000 : 0
      if (!dirty && frozen) {
        last = now
        return
      }
      if (!dirty && raw < (gpu ? 0.026 : 0.15)) return
      priorW = w
      priorH = h
      last = now
      const dt = frozen ? 0 : Math.min(raw, gpu ? 0.09 : 0.18)
      if (!dirty && gpu) {
        if (raw > 0.065) quality = Math.max(0.36, quality * 0.94)
        if (raw < 0.038) quality = Math.min(1, quality + 0.009)
      }
      if (!frozen) t += dt
      if (mode === 'explore') {
        view = { ...options, bulb: options.set === 'Mandelbulb' ? 1 : 0 }
        if (!manual.current && view.bulb === 1)
          view.angles = [options.angles[0] + t * 0.14, options.angles[1]]
      } else if (manual.current) view = camera.current
      else view = tour(mode === 'understand' ? t * 0.77 : t)
      camera.current = view
      const maxPixels = gpu
        ? frozen
          ? 1650000
          : (view.bulb > 0 ? 490000 : 820000) * quality
        : view.bulb > 0.5
          ? 18000
          : Math.min(42000, 6000000 / (100 + 10 * view.depth))
      const dpi = Math.min(devicePixelRatio, 1.8, Math.sqrt(maxPixels / (w * h)))
      const width = Math.round(w * dpi),
        height = Math.round(h * dpi)
      if (c.width !== width || c.height !== height) {
        c.width = width
        c.height = height
      }
      if (gpu) gpu.draw(view, t)
      else if (cpu) {
        drawCPU(cpu, view, t)
        last = performance.now()
      }
      if (caption.current) {
        const label =
          view.set === 'Mandelbrot'
            ? 'Mandelbrot  /  ' + multiplier(view.depth)
            : view.set === 'Julia'
              ? 'Julia  /  c = ' +
                view.julia[0].toFixed(3) +
                (view.julia[1] >= 0 ? ' + ' : ' − ') +
                Math.abs(view.julia[1]).toFixed(3) +
                'i'
              : 'Mandelbulb  /  Power ' + view.power
        if (caption.current.textContent !== label) caption.current.textContent = label
      }
      first = false
      redraw.current = false
    }
    frame = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(frame)
      gpu?.dispose()
      c.removeEventListener('wheel', wheel)
      c.removeEventListener('webglcontextlost', lost)
      c.onpointerdown = c.onpointermove = null
    }
  }, [fallback])
  const { set, depth, palette, count, julia, power, destination, flight } = options
  const patch = (next: Partial<View>) => choose((prev) => ({ ...prev, ...next }))
  const changeSet = (set: View['set']) => {
    manual.current = false
    choose({ ...initial, palette, set, count: set === 'Mandelbulb' ? 12 : set === 'Mandelbrot' ? 768 : 240 })
  }
  return (
    <>
      <canvas
        key={String(fallback)}
        ref={canvas}
        className="math-canvas"
        aria-label="Fractal visualization"
      />
      <div className="math-caption">
        <span ref={caption} />
        {held && mode !== 'explore' && (
          <button
            style={{ marginLeft: 14, color: 'var(--tint)', pointerEvents: 'auto' }}
            onClick={() => {
              hold(false)
              manual.current = false
              redraw.current = true
            }}
          >
            Resume tour ↗
          </button>
        )}
      </div>
      {mode === 'explore' && (
        <Controls>
          <div className="math-row">
            {planes.map((name) => (
              <button key={name} aria-pressed={set === name} onClick={() => changeSet(name)}>
                {name}
              </button>
            ))}
          </div>
          {set === 'Mandelbrot' && (
            <label>
              Boundary
              <select
                value={destination}
                onChange={(e) => patch({ destination: +e.target.value, count: Math.max(900, count) })}
              >
                {['Spiral', 'Antenna', 'Branches'].map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {set !== 'Mandelbulb' && (
            <label>
              Zoom · {multiplier(depth)}
              <input
                aria-label="Zoom"
                type="range"
                value={depth}
                min={0}
                max={set === 'Julia' ? 6 : 54}
                step={0.01}
                onChange={(e) =>
                  patch({
                    depth: +e.target.value,
                    count:
                      set === 'Mandelbrot' ? Math.max(count, Math.round(168 + 15 * +e.target.value)) : count,
                  })
                }
              />
            </label>
          )}
          {set === 'Julia' && (
            <>
              <label>
                Real part · {julia[0].toFixed(3)}
                <input
                  type="range"
                  min={-1.8}
                  max={0.8}
                  value={julia[0]}
                  step={0.001}
                  onChange={(e) => patch({ julia: [+e.target.value, julia[1]] })}
                />
              </label>
              <label>
                Imaginary part · {julia[1].toFixed(3)}
                <input
                  type="range"
                  min={-1.1}
                  max={1.1}
                  value={julia[1]}
                  step={0.001}
                  onChange={(e) => patch({ julia: [julia[0], +e.target.value] })}
                />
              </label>
            </>
          )}
          {set === 'Mandelbulb' && (
            <>
              <label>
                Fly in · {Math.round(flight * 100)}%
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.001}
                  value={flight}
                  onChange={(e) => patch({ flight: +e.target.value })}
                />
              </label>
              <label>
                Power · {power}
                <input
                  type="range"
                  min={3}
                  max={12}
                  value={power}
                  onChange={(e) => patch({ power: +e.target.value })}
                />
              </label>
            </>
          )}
          <label>
            Iterations · {count}
            <input
              type="range"
              min={set === 'Mandelbulb' ? 3 : 12}
              max={set === 'Mandelbulb' ? 17 : 1024}
              value={count}
              onChange={(e) => patch({ count: +e.target.value })}
            />
          </label>
          <label>
            Palette
            <select value={palette} onChange={(e) => patch({ palette: +e.target.value })}>
              {['Supernova', 'Molten gold', 'Bioluminescence', 'Ultraviolet'].map((name, i) => (
                <option value={i} key={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <div className="math-row">
            <button onClick={() => changeSet(set)}>Reset view</button>
          </div>
          <small>
            {set === 'Mandelbulb'
              ? 'Drag to orbit. Scroll to move closer.'
              : set === 'Julia'
                ? 'Move across the image to vary c.'
                : 'Scroll or drag vertically to zoom along the selected boundary.'}
          </small>
        </Controls>
      )}
    </>
  )
}
