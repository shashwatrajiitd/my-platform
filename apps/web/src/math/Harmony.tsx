import { useMusicFocus } from '../audio/Music'
import { useEffect, useRef, useState } from 'react'
import { Controls, type ChapterProps } from './shared'
import { spectrum, endpoint, resample, type Point } from './fourier'
import { instrument, spectrogram } from './harmonicAudio'
import { context, frames, clamp } from '@/play/hooks'

const tau = Math.PI * 2
const presets = ['Shashwat', 'Trefoil', 'Rose']
const levels = [1, 0.1, 0.57, 0.12, 0.31, 0.045, 0.17, 0.06]
function signature() {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  // Original single-line lettering. The return stroke closes the period.
  path.setAttribute(
    'd',
    'M 109 77 C 157 6 106 14 57 55 C-9 111 112 72 93 123 C74 179 -32 192 22 141 Q61 112 122 113 Q194 13 162 16 Q141 20 105 161 Q175 53 146 132 Q123 186 204 108 Q176 95 163 139 Q155 181 205 104 Q163 191 249 92 C215 127 292 127 237 153 Q197 171 272 111 Q345 4 310 12 Q287 23 258 157 Q322 58 302 128 Q288 181 350 104 Q313 197 363 120 Q339 191 408 100 Q381 119 400 119 Q387 165 409 144 Q449 104 438 104 Q418 99 394 143 Q390 179 439 107 Q405 192 479 109 Q542 2 501 46 Q432 189 495 141 L541 106 Q426 105 448 110 L530 112 Q521 139 345 156 Q-16 195 31 144 L109 77',
  )
  const len = path.getTotalLength()
  return Array.from({ length: 512 }, (_, i): Point => {
    const point = path.getPointAtLength((i * len) / 512)
    return [(point.x - 271) / 296, (98 - point.y) / 296]
  })
}
function preset(id: number): Point[] {
  if (id === 0) return signature()
  return Array.from({ length: 512 }, (_, i) => {
    const a = (i * tau) / 512
    const r = 0.38 + 0.22 * Math.cos(7 * a)
    return id === 1
      ? [0.215 * (Math.sin(a) + 2 * Math.sin(2 * a)), 0.215 * (Math.cos(a) - 2 * Math.cos(2 * a))]
      : [r * Math.cos(a), r * Math.sin(a)]
  })
}
function segment(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  u: number,
  v: number,
  color: string,
  w = 1,
) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(u, v)
  ctx.strokeStyle = color
  ctx.lineWidth = w
  ctx.stroke()
}
export default function Harmony({ mode, paused }: ChapterProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    spectrumCanvas = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLSpanElement>(null)
  const [domain, setDomain] = useState(0),
    [pen, draw] = useState(false),
    [source, select] = useState(0),
    [count, terms] = useState(170)
  const [speed, setSpeed] = useState(1),
    [solo, isolate] = useState(-1),
    [hz, tune] = useState(165),
    [mix, setMix] = useState(levels),
    [sound, toggle] = useState(false)
  const [custom, store] = useState<Point[]>([]),
    [tone, choose] = useState(-1),
    [error, warn] = useState(false)
  useMusicFocus(sound)
  const soundRef = useRef<ReturnType<typeof instrument>>()
  const v = useRef({ mode, paused, domain, count, speed, solo, pen, hz, mix, tone })
  v.current = { mode, paused, domain, count, speed, solo, pen, hz, mix, tone }
  const points = useRef<Point[]>([])
  function silent() {
    const previous = soundRef.current
    soundRef.current = undefined
    previous?.stop()
    toggle(false)
  }
  function listen() {
    if (sound) {
      silent()
      return
    }
    try {
      const device = instrument()
      soundRef.current = device
      device.opened.catch(() => {
        if (soundRef.current === device) {
          warn(true)
          silent()
        }
      })
      warn(false)
      toggle(true)
    } catch {
      warn(true)
    }
  }
  useEffect(() => {
    soundRef.current?.update(
      hz,
      mix.map((a, k) => (tone === -1 || tone === k ? a : 0)),
    )
  }, [sound, hz, mix, tone])
  useEffect(() => {
    if (mode !== 'explore' || domain === 0 || paused) silent()
    if (mode !== 'explore') {
      draw(false)
      isolate(-1)
    }
  }, [mode, domain, paused])
  useEffect(
    () => () => {
      const device = soundRef.current
      soundRef.current = undefined
      device?.stop()
    },
    [],
  )
  useEffect(() => {
    const c = canvas.current!,
      water = spectrumCanvas.current!,
      gpu = spectrogram(water)
    const path = source === 3 ? resample(custom) : preset(source)
    const all = spectrum(path)
    const dc = all.find((t) => t.n === 0)!
    const frequencies = all.filter((t) => t.n !== 0)
    const data = new Uint8Array(256)
    const dimensions = () => {
      const b = c.getBoundingClientRect()
      const scale = Math.min(b.width * 0.46, b.height * (source === 0 ? 0.75 : 0.57))
      return { scale, cx: b.width / 2, cy: b.height * 0.54 }
    }
    function point(e: PointerEvent): Point {
      const { scale, cx, cy } = dimensions(),
        b = c.getBoundingClientRect()
      return [(e.clientX - b.x - cx) / scale, (cy - e.clientY + b.y) / scale]
    }
    c.onpointerdown = (e) => {
      if (!v.current.pen) return
      c.setPointerCapture(e.pointerId)
      points.current = [point(e)]
    }
    c.onpointermove = (e) => {
      if (!c.hasPointerCapture(e.pointerId) || !v.current.pen) return
      const line = points.current,
        [x, y] = point(e),
        [a, b] = line[line.length - 1]
      if (Math.hypot(x - a, y - b) > 0.003) line.push([x, y])
    }
    c.onpointerup = (e) => {
      if (!c.hasPointerCapture(e.pointerId)) return
      const line = points.current
      if (line.length > 2) {
        store(line)
        select(3)
        draw(false)
        isolate(-1)
        terms(200)
      }
      points.current = []
    }
    let time = 0,
      turn = 0.57,
      cached = '',
      trace: Point[] = []
    const stop = frames((_, dt) => {
      const { ctx, w, h } = context(c),
        { mode, paused, count, speed, domain, pen, solo, mix, tone, hz } = v.current
      if (!w || !h) return
      const { scale, cx, cy } = dimensions()
      if (!paused && !pen) {
        time = (time + dt * speed) % 36
        turn = (turn + (dt * speed) / 9) % 1
      }
      const tour = mode === 'experience' && (!paused || time > 0)
      const sheet = tour ? (time < 23 ? 0 : time < 29 ? 1 : 2) : mode === 'understand' ? 0 : domain
      const controls = mode === 'explore'
      const total = tour
        ? Math.min(360, Math.floor(1 + Math.pow(Math.max(0, time - 1.6) * 1.58, 2)))
        : mode === 'understand'
          ? 24
          : count
      const soloIndex = controls ? solo : -1
      const radii = soloIndex === -1 ? frequencies.slice(0, total) : [frequencies[soloIndex]]
      const effective = mix.map((m, i) => (tone === -1 || tone === i ? m : 0))
      ctx.clearRect(0, 0, w, h)
      water.style.opacity = sheet === 2 ? '.9' : '0'
      const sceneTime = tour ? (time < 1.6 ? 0.5 + time * 0.25 : ((time - 1.6) / 9) % 1) : turn
      function label(s: string) {
        if (caption.current && caption.current.textContent !== s) caption.current.textContent = s
      }
      if (sheet === 0) {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(scale, -scale)
        function stroke(path: Point[], color: string, size: number) {
          ctx.beginPath()
          for (const [x, y] of path) ctx.lineTo(x, y)
          ctx.lineWidth = size / scale
          ctx.strokeStyle = color
          ctx.stroke()
        }
        if (pen) {
          stroke(points.current, '#ffdc82', 2)
          label('Draw a continuous line · release to reconstruct')
          ctx.restore()
          return
        }
        const key = total + '/' + soloIndex
        if (key !== cached) {
          trace = Array.from({ length: 513 }, (_, j) => endpoint([dc, ...radii], j / 512))
          cached = key
        }
        const reveal = soloIndex === -1
        if (reveal && (!tour || time > 5)) stroke(path, '#c8d5ff33', 1.1)
        stroke(trace, '#fff0c428', 1)
        const end = Math.floor(sceneTime * 512)
        const actual = endpoint([dc, ...radii], sceneTime)
        ctx.shadowColor = '#ffaa28'
        ctx.shadowBlur = 13
        stroke([...trace.slice(0, end + 1), actual], '#ffcf74', 2.1)
        ctx.shadowBlur = 0
        let x = dc.x,
          y = dc.y
        for (let k = 0; k < radii.length; k++) {
          const { radius: r, phase, n } = radii[k],
            a = phase + sceneTime * tau * n
          const nx = x + Math.cos(a) * r,
            ny = y + Math.sin(a) * r
          if (r * scale > 0.48) {
            ctx.beginPath()
            ctx.arc(x, y, r, 0, tau)
            ctx.strokeStyle = k === 0 ? '#fffceccc' : '#b9d7ee6b'
            ctx.lineWidth = 0.86 / scale
            ctx.stroke()
            segment(ctx, x, y, nx, ny, '#ffe8ae99', 0.96 / scale)
          }
          x = nx
          y = ny
        }
        ctx.beginPath()
        ctx.arc(x, y, 4 / scale, 0, tau)
        ctx.fillStyle = '#fffce3'
        ctx.shadowColor = '#ffd679'
        ctx.shadowBlur = 16
        ctx.fill()
        ctx.restore()
        label(
          (soloIndex === -1
            ? total + ' rotating ' + (total === 1 ? 'circle' : 'circles')
            : 'Frequency n = ' + frequencies[soloIndex].n) +
            ' · ' +
            (presets[source] || 'Your drawing'),
        )
      } else {
        const pad = w * 0.08,
          cw = w - 2 * pad
        ctx.save()
        if (tour) ctx.globalAlpha = clamp((time - (sheet === 1 ? 23 : 29)) * 2)
        const wave = (x: number, i: number) =>
          Math.sin(tau * (i + 1) * ((x * 2 * hz) / 165 - 0.21 * time)) * effective[i]
        if (sheet === 1) {
          segment(ctx, pad, cy, w - pad, cy, '#6c8abe44')
          for (let j = -1; j < 8; j++) {
            ctx.beginPath()
            for (let i = 0; i <= 720; i++) {
              let y = 0
              if (j < 0) for (let k = 0; k < 8; k++) y += wave(i / 720, k)
              else y = wave(i / 720, j)
              ctx.lineTo(pad + (i * cw) / 720, cy - h * 0.142 * y)
            }
            ctx.strokeStyle = j < 0 ? '#ffdb91' : '#99d4ff50'
            ctx.lineWidth = j < 0 ? 2.4 : 1
            ctx.stroke()
          }
          label('Time domain · ' + hz + ' Hz fundamental')
        } else {
          const live = soundRef.current,
            raw = live?.levels()
          data.fill(0)
          for (let k = 0; k < 8; k++) {
            const x = pad + (cw * (k + 0.5)) / 8,
              level = effective[k]
            const measured =
              raw && live ? raw[Math.round((hz * (k + 1) * 2048) / live.sampleRate)] / 255 : level
            for (let j = -6; j <= 6; j++)
              data[16 + 32 * k + j] = Math.round(255 * measured * Math.exp((-j * j) / 10))
            const y = h * (0.75 - level * 0.46)
            segment(ctx, x, h * 0.75, x, y, '#edc275', Math.max(3, cw / 80))
            ctx.fillStyle = '#f9e1af'
            ctx.font = (w < 500 ? 9 : 12) + 'px Plex'
            ctx.textAlign = 'center'
            ctx.fillText(String((k + 1) * hz), x, h * 0.75 + 20)
            ctx.beginPath()
            ctx.arc(x, y, 3.3, 0, tau)
            ctx.fill()
          }
          if (!paused || !time) gpu?.render(data)
          label('Frequency · Hz · ' + (raw ? 'Live spectrum behind amplitudes' : 'Harmonic amplitudes'))
        }
        ctx.restore()
      }
    })
    return () => {
      stop()
      gpu?.dispose()
      c.onpointerdown = c.onpointermove = c.onpointerup = null
    }
  }, [source, custom])
  return (
    <>
      <div className="mx-fourier" />
      <canvas ref={spectrumCanvas} className="math-canvas" aria-hidden="true" style={{ opacity: 0 }} />
      <canvas
        ref={canvas}
        className="math-canvas"
        aria-label="Fourier drawing surface"
        style={{ cursor: pen ? 'crosshair' : 'default' }}
      />
      <span className="math-caption" ref={caption} />
      {mode === 'explore' && (
        <Controls>
          <div className="math-row">
            {['Drawing', 'Time', 'Frequency'].map((name, i) => (
              <button
                key={name}
                aria-pressed={domain === i}
                onClick={() => {
                  setDomain(i)
                  draw(false)
                }}
              >
                {name}
              </button>
            ))}
          </div>
          {domain === 0 ? (
            <>
              <label>
                Path
                <select
                  value={source}
                  onChange={(e) => {
                    select(+e.target.value)
                    draw(false)
                    isolate(-1)
                  }}
                >
                  {[...presets, ...(custom.length ? ['Your drawing'] : [])].map((n, i) => (
                    <option key={i} value={i}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <button aria-pressed={pen} onClick={() => draw(!pen)}>
                {pen ? 'Cancel drawing' : 'Draw your own'}
              </button>
              <label>
                Harmonics · {count}
                <input
                  type="range"
                  min="1"
                  max="511"
                  value={count}
                  onChange={(e) => {
                    terms(+e.target.value)
                    isolate(-1)
                  }}
                />
              </label>
              <label>
                Isolate a circle
                <select value={solo} onChange={(e) => isolate(+e.target.value)}>
                  <option value={-1}>All selected</option>
                  {Array.from({ length: Math.min(24, count) }, (_, i) => (
                    <option key={i} value={i}>
                      Rank {i + 1} by amplitude
                    </option>
                  ))}
                </select>
              </label>
              <small>
                Drag a continuous stroke. The final point connects to the first to form a repeating path.
              </small>
            </>
          ) : (
            <>
              <button aria-pressed={sound} disabled={paused} onClick={listen}>
                {sound ? 'Mute chord' : 'Listen'}
              </button>
              {error && <small>Audio unavailable. Check playback permissions.</small>}
              {paused && <small>Resume motion to enable sound.</small>}
              <label>
                Fundamental · {hz} Hz
                <input type="range" min="80" max="440" value={hz} onChange={(e) => tune(+e.target.value)} />
              </label>
              <label>
                Hear one frequency
                <select value={tone} onChange={(e) => choose(+e.target.value)}>
                  <option value={-1}>Full mix</option>
                  {mix.map((_, i) => (
                    <option key={i} value={i}>
                      {(i + 1) * hz} Hz
                    </option>
                  ))}
                </select>
              </label>
              {mix.map((m, i) => (
                <label key={i}>
                  {(i + 1) * hz} Hz · {Math.round(m * 100)}%
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={m}
                    onChange={(e) => setMix(mix.map((a, k) => (k === i ? +e.target.value : a)))}
                  />
                </label>
              ))}
            </>
          )}
          <label>
            Animation speed · {speed}×
            <input
              type="range"
              min=".25"
              max="2"
              step=".25"
              value={speed}
              onChange={(e) => setSpeed(+e.target.value)}
            />
          </label>
        </Controls>
      )}
    </>
  )
}
