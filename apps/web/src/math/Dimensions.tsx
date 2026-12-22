'use client'

import { useEffect, useRef, useState } from 'react'
import { Controls, type ChapterProps } from './shared'
import {
  clamp,
  describe,
  planes,
  sceneAt,
  stages,
  starting,
  tau,
  type GeometryState,
} from './dimensionsGeometry'
import { dimensionsScene } from './dimensionsScene'
import { drawDimensionsCanvas } from './dimensionsCanvas'

export default function Chapter({ mode, paused }: ChapterProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLSpanElement>(null)
  const [fallback, software] = useState(false)
  const [options, choose] = useState(starting)
  const [plane, select] = useState(2)
  const autoTime = useRef(0)
  function stopRotation() {
    const t = autoTime.current
    autoTime.current = 0
    return options.angles.map((a, i) => {
      const theta = a + (i === 2 ? 0.39 : i === 4 ? 0.21 : i === 5 ? 0.17 : 0) * t
      return Math.atan2(Math.sin(theta), Math.cos(theta))
    })
  }
  const state = useRef({ mode, paused, options })
  state.current = { mode, paused, options }
  const redraw = useRef(true)
  const camera = useRef({ yaw: 0, pitch: 0, zoom: 1 })
  useEffect(() => {
    redraw.current = true
  }, [mode, paused, options])
  useEffect(() => {
    camera.current = { yaw: 0, pitch: 0, zoom: 1 }
    redraw.current = true
  }, [mode, options.stage])
  useEffect(() => {
    const c = canvas.current!
    const gl = fallback ? null : dimensionsScene(c)
    if (!gl && !fallback) {
      software(true)
      return
    }
    const cpu = fallback ? c.getContext('2d') : null
    const lost = (e: Event) => {
      e.preventDefault()
      software(true)
    }
    c.addEventListener('webglcontextlost', lost)
    let x = 0,
      y = 0
    c.onpointerdown = (e) => {
      x = e.clientX
      y = e.clientY
      c.setPointerCapture(e.pointerId)
    }
    c.onpointermove = (e) => {
      if (!c.hasPointerCapture(e.pointerId)) return
      camera.current.yaw += (e.clientX - x) * 0.009
      camera.current.pitch += (e.clientY - y) * 0.009
      x = e.clientX
      y = e.clientY
      redraw.current = true
    }
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      camera.current.zoom = clamp(camera.current.zoom * Math.exp(-e.deltaY * 0.001), 0.52, 2.5)
      redraw.current = true
    }
    c.addEventListener('wheel', wheel, { passive: false })
    let scheduled = 0,
      elapsed = 0,
      previous = 0,
      w = 0,
      h = 0
    function render(now: number) {
      scheduled = requestAnimationFrame(render)
      const { paused, mode, options } = state.current
      if (document.hidden || !c.clientWidth || !c.clientHeight) {
        previous = 0
        return
      }
      const dirty = redraw.current || !previous || c.clientWidth !== w || c.clientHeight !== h
      const delta = previous ? (now - previous) / 1000 : 0
      if (!dirty && (paused || (mode === 'explore' && !options.spin))) {
        previous = now
        return
      }
      if (!dirty && delta < (gl ? 0.021 : 0.043)) return
      w = c.clientWidth
      h = c.clientHeight
      previous = now
      const dt = paused ? 0 : Math.min(0.08, delta)
      elapsed += dt
      let v: GeometryState,
        fade = 1
      if (mode === 'explore') {
        if (options.spin) autoTime.current += dt
        const time = autoTime.current
        v = { ...options }
        if (v.stage === 'Tesseract') {
          v.angles = v.angles.slice()
          v.angles[2] += time * 0.39
          v.angles[4] += time * 0.21
          v.angles[5] += time * 0.17
        }
      } else {
        const tour = sceneAt(paused && elapsed === 0 ? 23 : elapsed * (mode === 'understand' ? 0.76 : 1))
        v = tour.frame
        fade = tour.fade
      }
      v = { ...v, ...camera.current }
      c.style.opacity = String(fade)
      const seconds = mode === 'explore' ? autoTime.current : elapsed
      if (gl) gl.draw(v, seconds)
      else if (cpu) drawDimensionsCanvas(cpu, v, seconds)
      if (caption.current) {
        const text = describe(v)
        if (caption.current.textContent !== text) caption.current.textContent = text
      }
      redraw.current = false
    }
    scheduled = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(scheduled)
      gl?.dispose()
      c.removeEventListener('wheel', wheel)
      c.removeEventListener('webglcontextlost', lost)
      c.onpointerdown = c.onpointermove = null
    }
  }, [fallback])
  const { stage, spin, dimension, angles, orthographic, perspective, opacity, fibers, twist, slices } =
    options
  function patch(update: Partial<GeometryState>) {
    choose((prev) => ({ ...prev, ...update }))
  }
  function reset(stage: GeometryState['stage']) {
    camera.current = { yaw: 0, pitch: 0, zoom: 1 }
    autoTime.current = 0
    choose({ ...starting, stage, spin: stage !== 'Build' })
  }
  return (
    <>
      <canvas
        key={String(fallback)}
        ref={canvas}
        className="math-canvas"
        aria-label="Higher-dimensional geometry. Drag to rotate."
      />
      <span ref={caption} className="math-caption" />
      {mode === 'explore' && (
        <Controls>
          <div className="math-row">
            {stages.map((name) => (
              <button key={name} aria-pressed={name === stage} onClick={() => reset(name)}>
                {name}
              </button>
            ))}
          </div>
          {stage === 'Build' && (
            <label>
              Dimensions · {dimension.toFixed(2)}
              <input
                type="range"
                min={0}
                max={4}
                step={0.01}
                value={dimension}
                onChange={(e) => patch({ dimension: +e.target.value })}
              />
            </label>
          )}
          {stage === 'Tesseract' && (
            <>
              <div className="math-row">
                {planes.map((a, i) => (
                  <button key={a} aria-pressed={plane === i} onClick={() => select(i)}>
                    {a}
                  </button>
                ))}
              </div>
              <label>
                {planes[plane]} angle · {Math.round((angles[plane] * 360) / tau)}°
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={Math.round((angles[plane] * 360) / tau)}
                  onChange={(e) =>
                    patch({
                      angles: stopRotation().map((a, i) => (i === plane ? (+e.target.value * tau) / 360 : a)),
                      spin: false,
                    })
                  }
                />
              </label>
            </>
          )}
          {(stage === 'Build' || stage === 'Tesseract') && (
            <label>
              4D projection
              <select
                value={orthographic ? 'orthographic' : 'perspective'}
                onChange={(e) => patch({ orthographic: e.target.value === 'orthographic' })}
              >
                <option value="perspective">Perspective</option>
                <option value="orthographic">Orthographic</option>
              </select>
            </label>
          )}
          {stage === 'Hopf' && (
            <>
              <label>
                Circles · {fibers}
                <input
                  type="range"
                  min={2}
                  max={360}
                  value={fibers}
                  onChange={(e) => patch({ fibers: +e.target.value })}
                />
              </label>
              <label>
                Twist · {Math.round(twist * 100)}%
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={twist}
                  onChange={(e) => patch({ twist: +e.target.value })}
                />
              </label>
            </>
          )}
          {stage === 'Slice' && (
            <label>
              Slicing plane · w = {slices.toFixed(2)}
              <input
                type="range"
                min={-1}
                max={1}
                step={0.01}
                value={slices}
                onChange={(e) => patch({ slices: +e.target.value })}
              />
            </label>
          )}
          <label>
            Perspective · {Math.round(perspective * 100)}%
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={perspective}
              onChange={(e) => patch({ perspective: +e.target.value })}
            />
          </label>
          <label>
            Opacity · {Math.round(opacity * 100)}%
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={opacity}
              onChange={(e) => patch({ opacity: +e.target.value })}
            />
          </label>
          <div className="math-row">
            {stage !== 'Build' && (
              <button
                aria-pressed={spin}
                onClick={() =>
                  patch({ spin: !spin, angles: stage === 'Tesseract' ? stopRotation() : angles })
                }
              >
                Auto-rotate
              </button>
            )}
            <button onClick={() => reset(stage)}>Reset view</button>
          </div>
          <small>
            {stage === 'Build'
              ? 'Extend a new axis to double the vertices.'
              : stage === 'Tesseract'
                ? 'Combine rotations in all six planes.'
                : stage === 'Hopf'
                  ? 'Each circle is one fiber projected from the three-sphere.'
                  : stage === 'Klein'
                    ? 'Trace the half-turn that joins the two ends of this surface.'
                    : 'Slide from one pole of the three-sphere to the other.'}{' '}
            Drag to rotate.
          </small>
        </Controls>
      )}
    </>
  )
}
