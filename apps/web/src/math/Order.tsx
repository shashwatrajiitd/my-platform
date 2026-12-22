import { useEffect, useRef, useState } from 'react'
import { Controls, type ChapterProps } from './shared'
import { clamp, diagonal, getGrid, left, right, sieve, smooth, zeros } from './zetaMath'
import { chart, numberAtlas, numbers, overlay } from './zetaArt'
import { createTerrain, type Projection } from './zetaTerrain'
import { annotate, cursorT, guidedProgress, mapping } from './zetaLesson'

const names = ['The primes', 'Ulam spiral', 'Complex plane', 'Landscape', 'Critical line', 'Connection']
const durations = [9, 12, 20, 11, 16, 14]
const initial = {
  stage: 0,
  pass: 0,
  tracePoint: true,
  point: 0.5,
  scale: 1,
  trace: true,
  zoom: 1,
  shift: 0,
  sigma: 0.5,
  angle: -0.29,
  tilt: 43,
  coloring: 0,
  zero: 0,
  count: 64,
  probe: 42,
}
type View = typeof initial
const fmt = (v: number) => String(v).padStart(2, '0')

function projection(v: View, progress: number, w: number, h: number, touring: boolean) {
  const aspect = w / h
  const cross = v.stage === 4
  const map = v.stage === 2
  const zoom = v.zoom * (touring && map ? 1 + 0.33 * smooth(progress) : 1)
  const sweep = touring ? smooth(progress) * 7 : 0
  const focus = touring ? Math.min(7, Math.floor(sweep + 0.5)) : v.zero
  const track = touring
    ? zeros[Math.floor(sweep)] + (zeros[Math.ceil(sweep)] - zeros[Math.floor(sweep)]) * smooth(sweep % 1)
    : zeros[focus]
  const reveal = map ? 0 : touring && !cross ? smooth(progress * 3) : 1
  const shift = cross ? track : map ? 17.2 + progress * 3 : 26 + 8 * (progress - 0.5)
  const span = ((cross ? 14 : 39) * clamp(Math.sqrt(aspect / 1.65), 0.42, 1.22)) / zoom
  const camera: Projection = {
    center: clamp(shift + v.shift, -2, cross ? 49.9 : 48),
    sigma: v.sigma + (cross && h < 540 ? 0.7 : 0),
    span,
    depth: (cross ? 4.9 : map ? 8.5 : 9.6) / Math.sqrt(zoom),
    tilt: reveal * ((v.tilt * Math.PI) / 180),
    angle: reveal * (touring ? 0.29 * Math.sin(5 * progress - 0.92) : v.angle),
    coloring: v.coloring,
    line: cross ? 1 : map ? 0.53 : 0,
  }
  return { camera, selected: cross ? focus : -1 }
}

export default function Order({ mode, paused }: ChapterProps) {
  const [view, update] = useState(initial)
  const terrainCanvas = useRef<HTMLCanvasElement>(null),
    drawing = useRef<HTMLCanvasElement>(null),
    reading = useRef<HTMLSpanElement>(null)
  const live = useRef({ view, mode, paused })
  live.current = { view, mode, paused }
  const pos = useRef({ x: 0, y: 0, span: 34, depth: 8 })
  const stage = view.stage
  const patch = (changes: Partial<View>) => update((v) => ({ ...v, ...changes }))
  function open(i: number) {
    update((v) => ({ ...initial, stage: i, coloring: v.coloring, zero: v.zero }))
  }
  useEffect(() => {
    function choose(e: Event) {
      const stage = (e as CustomEvent<number>).detail
      if (Number.isInteger(stage) && stage >= 0 && stage < 6) open(stage)
    }
    window.addEventListener('mx-stage', choose)
    return () => window.removeEventListener('mx-stage', choose)
  }, [])
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('mx-order', { detail: stage }))
  }, [mode, stage])
  useEffect(() => {
    const c = drawing.current!,
      back = terrainCanvas.current!,
      ctx = c.getContext('2d')!
    let active = true,
      field: Float32Array | undefined,
      terrain: ReturnType<typeof createTerrain> | undefined
    let dirty = true
    getGrid().then((v) => {
      if (active) {
        field = v
        dirty = true
      }
    })
    let atlas: HTMLCanvasElement | undefined
    let last = performance.now(),
      clock = 0,
      current = -1,
      frame = 0,
      elapsed = 0,
      before = 0
    let lastState: typeof live.current | undefined
    const observer = new ResizeObserver(() => {
      dirty = true
    })
    observer.observe(c)
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      const state = live.current
      const { view: v, mode, paused } = state
      const dt = clamp((now - last) / 1000, 0, 0.1)
      const touring = mode !== 'explore'
      const mountains = v.stage >= 2 && v.stage <= 4
      const motion = touring || v.stage < 2 || v.stage === 4
      if (document.hidden || (!dirty && lastState === state && (paused || !motion || now - before < 30)))
        return
      const w = c.clientWidth,
        h = c.clientHeight
      if (!w || !h) return
      lastState = state
      dirty = false
      before = now
      last = now
      if (current !== v.stage) {
        current = v.stage
        elapsed = paused && touring ? [6, 8, 2, 6, 0, 12][current] : 0
      }
      if (!paused) {
        clock += dt
        if (touring) elapsed += dt
      }
      const run = clamp(elapsed / durations[current])
      // Keep the selected lesson visible as its visual repeats. Only
      // Experience advances automatically to a new lesson.
      if (mode === 'understand' && elapsed >= durations[current] + 2) elapsed = 0
      if (mode === 'experience' && run >= 1) {
        update((old) => ({ ...initial, stage: (old.stage + 1) % 6 }))
        return
      }
      const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(2200000 / (w * h)))
      if (c.width !== Math.round(w * ratio) || c.height !== Math.round(h * ratio)) {
        c.width = Math.round(w * ratio)
        c.height = Math.round(h * ratio)
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, w, h)
      back.style.visibility = mountains ? 'visible' : 'hidden'
      const progress = touring ? run : 0.5
      const ui = !c.closest('.mx-clean')
      const diagram = current === 2 && ui && (touring ? run < 0.72 : v.tracePoint)
      const blend = diagram && touring ? smooth((run - 0.64) / 0.08) : 0
      let caption = '',
        pass = 0,
        selectedZero = 0
      if (current <= 1) {
        atlas ??= numberAtlas()
        pass = current === 1 ? sieve.length : touring ? clamp((run - 0.05) / 0.8) ** 2 * sieve.length : v.pass
        const morph = current === 0 ? 0 : !touring ? 1 : smooth(run * 2)
        const count = numbers(ctx, atlas, w, h, clock, pass, morph, v.scale, v.trace)
        caption =
          current === 0 ? count + ' / 3,721' : morph > 0.96 ? count + ' / 22,801' : 'Winding the primes'
      } else if (diagram) {
        if (blend > 0 && field) {
          terrain ??= createTerrain(back, field)
          const { camera } = projection(v, progress, w, h, touring)
          terrain.draw(camera, w, h)
          overlay(ctx, w, h, camera, -1, clock)
          ctx.globalAlpha = 1 - blend
        }
        const fraction = touring ? guidedProgress(run / 0.72) : v.point
        mapping(ctx, w, h, fraction, touring ? smooth(run * 4) : 1)
        ctx.globalAlpha = 1
        caption = 't = ' + cursorT(fraction)
      } else if (mountains && field) {
        terrain ??= createTerrain(back, field)
        const { camera, selected } = projection(v, progress, w, h, touring)
        pos.current.span = camera.span
        pos.current.depth = camera.depth
        terrain.draw(camera, w, h)
        if (ui) overlay(ctx, w, h, camera, selected, clock)
        selectedZero = selected
        if (selected >= 0) caption = 'Re(s) = ½'
        else caption = current === 2 ? 's = σ + it' : 'Height from |ζ(s)|'
      } else if (mountains) {
        caption = 'Sampling ζ(s)…'
      } else {
        const count = touring ? Math.round(zeros.length * smooth(run * 1.18) ** 2) : v.count
        const probe = touring ? left + smooth(progress) * (right - left) : v.probe
        chart(ctx, w, h, count, probe)
        caption = 'x = ' + (Math.round(40 * probe) / 40).toFixed(3) + '  ·  ' + count + ' pairs'
      }
      const shade = ctx.createLinearGradient(0, 0, 0, h)
      shade.addColorStop(0, '#040508ee')
      shade.addColorStop(0.21, '#06070900')
      shade.addColorStop(0.79, '#06070900')
      shade.addColorStop(1, '#030406ed')
      ctx.fillStyle = shade
      ctx.fillRect(0, 0, w, h)
      if (ui && (current !== 3 || v.coloring === 0) && (current !== 1 || v.trace))
        annotate(
          ctx,
          w,
          h,
          current,
          current === 1 && !touring ? (clock % 12) / 12 : progress,
          pass,
          selectedZero,
        )
      if (reading.current && reading.current.textContent !== caption) reading.current.textContent = caption
    }
    frame = requestAnimationFrame(loop)
    return () => {
      active = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      terrain?.stop()
    }
  }, [])

  return (
    <>
      <canvas
        ref={terrainCanvas}
        className="math-canvas"
        aria-hidden="true"
        style={{ pointerEvents: 'none' }}
      />
      <canvas
        ref={drawing}
        className="math-canvas"
        aria-label={names[stage] + ' visualization'}
        style={{ cursor: stage > 1 && mode === 'explore' ? (stage === 5 ? 'crosshair' : 'grab') : 'default' }}
        onPointerDown={(e) => {
          if (mode !== 'explore') return
          e.currentTarget.setPointerCapture(e.pointerId)
          pos.current.x = e.clientX
          pos.current.y = e.clientY
        }}
        onPointerMove={(e) => {
          if (mode !== 'explore') return
          const c = e.currentTarget,
            b = c.getBoundingClientRect()
          if (stage === 2 && view.tracePoint) {
            if (!c.hasPointerCapture(e.pointerId)) return
            const size = Math.min((b.width - 38) * 0.44, (b.height - 162) * 0.79)
            patch({ point: clamp(0.5 + ((b.height * 0.495 - (e.clientY - b.top)) * 4.7) / (size * 4)) })
          } else if (stage === 5) {
            const margin = b.width < 600 ? 30 : b.width * 0.08
            const t = (e.clientX - b.x - margin) / (b.width - margin - (b.width < 600 ? 15 : margin))
            patch({ probe: Math.round((left + clamp(t) * (right - left)) * 40) / 40 })
          } else if ((stage === 2 || stage === 3 || stage === 4) && c.hasPointerCapture(e.pointerId)) {
            const p = pos.current,
              dx = (e.clientX - p.x) / b.width,
              dy = (e.clientY - p.y) / b.height
            p.x = e.clientX
            p.y = e.clientY
            update((v) =>
              stage === 4
                ? { ...v, angle: clamp(v.angle + 3 * dx, -0.78, 0.78), tilt: clamp(v.tilt + dy * 75, 15, 70) }
                : {
                    ...v,
                    shift: clamp(v.shift - dx * p.span, stage === 2 ? -20.7 : -28, stage === 2 ? 29.3 : 22),
                    sigma: clamp(v.sigma - dy * p.depth, -3, 4),
                  },
            )
          }
        }}
      />
      <div className="math-caption order-dock">
        <div>
          <span>{names[stage]}</span>
          <span ref={reading} />
        </div>
        <div role="group" aria-label="Stages">
          {names.map((name, i) => (
            <button
              key={name}
              aria-label={'Stage ' + (i + 1) + ' · ' + name}
              aria-pressed={stage === i}
              onClick={() => open(i)}
            >
              {fmt(i + 1)}
            </button>
          ))}
        </div>
      </div>
      <style>{`
    .math-caption.order-dock{pointer-events:auto;left:50%;transform:translateX(-50%);bottom:clamp(10px,2.5vh,24px);width:min(340px,94%);padding:9px 12px 8px;max-width:none;border-radius:16px;background:#090a0fce;border:1px solid #ffffff24;backdrop-filter:blur(15px);font:11px/1.25 Plex,monospace;letter-spacing:-.01em;text-transform:none}
    .order-dock>div{display:flex;justify-content:space-between;align-items:center;gap:4px}
    .order-dock>div:first-child{margin:0 4px 7px}
    .order-dock span:first-child{color:var(--tint)}
    .order-dock button{flex:1;line-height:30px;border-radius:8px;color:#dbdae2;background:#ffffff09}
    .order-dock button:hover{background:#ffffff26}
    .order-dock button[aria-pressed=true]{background:var(--tint);color:#221909}
    @media(max-width:380px){.math-caption.order-dock{font-size:10px}}
   `}</style>
      <Controls>
        <label>
          Stage
          <select value={stage} onChange={(e) => open(+e.target.value)}>
            {names.map((name, i) => (
              <option key={i} value={i}>
                {fmt(i + 1)} · {name}
              </option>
            ))}
          </select>
        </label>
        {stage === 0 && (
          <>
            <label>
              Sieve passes · {view.pass} / {sieve.length}
              <input
                type="range"
                min={0}
                max={sieve.length}
                value={view.pass}
                onChange={(e) => patch({ pass: +e.target.value })}
              />
            </label>
            <div className="math-row">
              <button
                onClick={() => patch({ pass: Math.min(view.pass + 1, sieve.length) })}
                disabled={view.pass >= sieve.length}
              >
                Next pass
              </button>
              <button onClick={() => patch({ pass: sieve.length })}>Only primes</button>
            </div>
            <small>
              {view.pass <= 1
                ? 'Set 1 aside. Cross out multiples of each prime, starting at its square.'
                : view.pass >= sieve.length
                  ? '519 primes remain. Look for structure in the spiral.'
                  : 'Removed composite multiples of ' + sieve[view.pass - 1] + '.'}
            </small>
          </>
        )}
        {stage === 1 && (
          <>
            <label>
              Magnification · {view.scale.toFixed(1)}×
              <input
                type="range"
                min="0.7"
                max="4"
                step=".1"
                value={view.scale}
                onChange={(e) => patch({ scale: +e.target.value })}
              />
            </label>
            <button aria-pressed={view.trace} onClick={() => patch({ trace: !view.trace })}>
              Trace a diagonal
            </button>
            <small>
              Count from 1 at the center in a square spiral. Each light marks a prime. The highlighted
              diagonal contains {diagonal.primes} primes in {diagonal.cells} positions across the full square.
            </small>
          </>
        )}
        {stage === 2 && (
          <>
            <div className="math-row">
              <button aria-pressed={view.tracePoint} onClick={() => patch({ tracePoint: true })}>
                Trace s → ζ(s)
              </button>
              <button aria-pressed={!view.tracePoint} onClick={() => patch({ tracePoint: false })}>
                Complex plane
              </button>
            </div>
            {view.tracePoint && (
              <>
                <label>
                  Imaginary part t · {cursorT(view.point)}
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step=".001"
                    value={view.point}
                    onChange={(e) => patch({ point: +e.target.value })}
                  />
                </label>
                <button onClick={() => patch({ point: 0.5 })}>Find the first zero</button>
                <small>
                  Drag the blue point up or down. The gold point follows its image under ζ. The series only
                  converges for Re(s) &gt; 1, so this curve uses analytic continuation.
                </small>
              </>
            )}
          </>
        )}
        {stage >= 2 && stage <= 4 && !(stage === 2 && view.tracePoint) && (
          <>
            {stage === 4 && (
              <label>
                Known zero · positive imaginary part
                <select value={view.zero} onChange={(e) => patch({ zero: +e.target.value })}>
                  {zeros.slice(0, 10).map((z, i) => (
                    <option key={i} value={i}>
                      γ{i + 1} ≈ {z.toFixed(9)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="math-row">
              {['Domain', 'Magnitude', 'Phase'].map((name, i) => (
                <button key={i} aria-pressed={view.coloring === i} onClick={() => patch({ coloring: i })}>
                  {name}
                </button>
              ))}
            </div>
            <label>
              Zoom · {view.zoom.toFixed(1)}×
              <input
                type="range"
                min="0.8"
                max="5"
                step=".1"
                value={view.zoom}
                onChange={(e) => patch({ zoom: +e.target.value })}
              />
            </label>
            {stage < 4 && (
              <>
                <label>
                  Imaginary center · {(view.shift + (stage === 2 ? 18.7 : 26)).toFixed(1)}
                  <input
                    type="range"
                    min={stage === 2 ? -20.7 : -28}
                    max={stage === 2 ? 29.3 : 22}
                    step=".1"
                    value={view.shift}
                    onChange={(e) => patch({ shift: +e.target.value })}
                  />
                </label>
                <label>
                  Real center · {view.sigma.toFixed(1)}
                  <input
                    type="range"
                    min="-3"
                    max="4"
                    step=".1"
                    value={view.sigma}
                    onChange={(e) => patch({ sigma: +e.target.value })}
                  />
                </label>
              </>
            )}
            {stage > 2 && (
              <label>
                Tilt · {view.tilt.toFixed(0)}°
                <input
                  type="range"
                  min="15"
                  max="70"
                  value={view.tilt}
                  onChange={(e) => patch({ tilt: +e.target.value })}
                />
              </label>
            )}
            <small>
              {stage === 4
                ? 'Drag to orbit. All ten listed zeros have real part ½. See Understand for the 2026 proof announcements and formal checks.'
                : stage === 3
                  ? 'Drag to pan. Height compresses |ζ| to show both the low valleys and sharp peaks.'
                  : 'Drag to pan. Imaginary values increase to the right and real values increase downward. Hue follows phase, bands show magnitude.'}
            </small>
          </>
        )}
        {stage === 5 && (
          <>
            <label>
              Zero pairs · {view.count}
              <input
                type="range"
                min={0}
                max={zeros.length}
                value={view.count}
                onChange={(e) => patch({ count: +e.target.value })}
              />
            </label>
            <div className="math-row">
              {[0, 8, 64, 256].map((i) => (
                <button key={i} aria-pressed={view.count === i} onClick={() => patch({ count: i })}>
                  {i}
                </button>
              ))}
            </div>
            <label>
              Inspect x · {view.probe.toFixed(3)}
              <input
                type="range"
                min={left}
                max={right}
                step=".025"
                value={view.probe}
                onChange={(e) => patch({ probe: +e.target.value })}
              />
            </label>
            <small>
              Blue shows the weighted count of prime powers minus x. Gold adds conjugate pairs of zeta zeros
              to reconstruct these fluctuations. At a jump the target is its midpoint. More pairs sharpen the
              fit overall, with ripples near jumps.
            </small>
          </>
        )}
        <button onClick={() => update({ ...initial, stage })}>Reset stage</button>
      </Controls>
    </>
  )
}
