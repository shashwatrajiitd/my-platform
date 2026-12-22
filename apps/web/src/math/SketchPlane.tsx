import { useEffect, useRef, useState } from 'react'
import { Controls } from './shared'
import { context, frames } from '@/play/hooks'
import { tessellation, diskMove, rhombs, type Vector } from './planeGeometry'

const { cos, sin, PI, exp } = Math
const tau = PI * 2
const tilings = [
  [7, 3],
  [8, 3],
  [5, 4],
  [4, 5],
]
function polygon(ctx: CanvasRenderingContext2D, vertices: Vector[], offset: Vector) {
  ctx.beginPath()
  for (const z of vertices) ctx.lineTo(...diskMove(z, offset))
  ctx.closePath()
}
function conformal(x: number, y: number, i: number): Vector {
  if (!i) return [x * x - y * y, 2 * x * y]
  if (i === 1) return [exp(x) * cos(y) - 1, exp(x) * sin(y)]
  const d = (x + 1) ** 2 + y * y || 1e-9
  return [(x * x + y * y - 1) / d, (2 * y) / d]
}
function laboratory(
  c: HTMLCanvasElement,
  id: number,
  get: () => { paused: boolean; choice: number; drive: number; second: number; auto: boolean; reset: number },
) {
  let previous = get(),
    position: Vector = [0, 0],
    last: Vector = [0, 0],
    time = 0,
    choice = -1,
    reset = -1
  let cells: ReturnType<typeof tessellation> = []
  let rhombi: ReturnType<typeof rhombs> = []
  let boundary = [0, 0, 0],
    dirty = true
  const raster = document.createElement('canvas')
  const res = 350
  raster.width = raster.height = res
  const pen = raster.getContext('2d')!,
    img = pen.createImageData(res, res)
  const observer = new ResizeObserver(() => {
    dirty = true
  })
  observer.observe(c)
  c.onpointerdown = (e) => {
    last = [e.clientX, e.clientY]
    c.setPointerCapture(e.pointerId)
  }
  c.onpointermove = (e) => {
    if (!c.hasPointerCapture(e.pointerId)) return
    const scale = id === 6 ? 1 / get().drive : 2 / Math.min(c.clientWidth, c.clientHeight)
    position[0] += (e.clientX - last[0]) * scale
    position[1] += (e.clientY - last[1]) * scale
    if (id === 1) {
      const d = Math.max(1, Math.hypot(...position) / 0.74)
      position = [position[0] / d, position[1] / d]
    }
    last = [e.clientX, e.clientY]
    dirty = true
  }
  const stop = frames((_, dt) => {
    const state = get(),
      { paused, drive, second, auto } = state
    if (previous === state && !dirty && (paused || !auto)) return
    if (!paused && auto) time += dt
    previous = state
    dirty = false
    if (reset !== state.reset) {
      position = [0, 0]
      time = 0
      reset = state.reset
    }
    const { ctx, w, h } = context(c)
    if (!w || !h) return
    const side = Math.min(w * 0.89, h * 0.77)
    ctx.fillStyle = '#060812'
    ctx.fillRect(0, 0, w, h)
    ctx.save()
    ctx.translate(w * 0.5, h * 0.54)
    if (id === 1) {
      if (state.choice !== choice) {
        choice = state.choice
        const [p, q] = tilings[choice]
        cells = tessellation(p, q)
      }
      const a = side * 0.5
      ctx.scale(a, a)
      ctx.rotate(time * 0.043)
      const offset: Vector = [position[0] + 0.13 * sin(time * 0.36), position[1]]
      ctx.arc(0, 0, 1, 0, tau)
      ctx.clip()
      ctx.lineWidth = 0.78 / a
      for (const cell of cells) {
        const center = diskMove(cell.pos, offset)
        const z = 1 - center[0] ** 2 - center[1] ** 2
        if (z < 0.005) continue
        polygon(ctx, cell.shape, offset)
        ctx.fillStyle = ['#0e626b', '#183d56', '#292445', '#0e353b'][cell.level % 4]
        ctx.fill()
        ctx.strokeStyle = '#ebb76d'
        ctx.stroke()
        if (z > 0.018) {
          polygon(ctx, cell.inner, offset)
          ctx.fillStyle = cell.level % 2 ? '#67e1d985' : '#ffdba795'
          ctx.fill()
        }
      }
    } else if (id === 2) {
      ctx.translate(position[0] * side * 0.5, position[1] * side * 0.5)
      ctx.scale(side * 0.225, -side * 0.225)
      const f = auto ? 0.5 - 0.5 * cos(time * 0.58) : drive
      for (let j = -10; j <= 10; j++)
        for (let k = 0; k < 2; k++) {
          ctx.beginPath()
          for (let t = 0; t <= 320; t++) {
            const b = t / 80 - 2,
              a = j / 5
            const x = k ? b : a,
              y = k ? a : b,
              [u, v] = conformal(x, y, state.choice)
            const xx = x + f * (u - x),
              yy = y + f * (v - y)
            if (Math.hypot(xx, yy) > 9) ctx.moveTo(xx, yy)
            else ctx.lineTo(xx, yy)
          }
          ctx.lineWidth = (j === 0 ? 2.6 : 1.15) / (side * 0.225)
          ctx.strokeStyle = k ? '#ffbd79c4' : '#67deffb5'
          ctx.stroke()
        }
    } else if (id === 6) {
      const x = -position[0] + time * 0.19,
        y = -position[1] + sin(time * 0.17),
        reach = Math.ceil((Math.max(w, h) / drive) * 0.56) + 6
      if (boundary[2] !== reach || Math.abs(x - boundary[0]) > 3 || Math.abs(y - boundary[1]) > 3) {
        boundary = [x, y, reach]
        rhombi = rhombs(x, y, reach)
      }
      ctx.scale(drive, drive)
      ctx.translate(-x, -y)
      ctx.lineWidth = 1 / drive
      for (const tile of rhombi) {
        const {
          x: a,
          y: b,
          u: [ux, uy],
          v: [vx, vy],
          wide,
          family,
        } = tile
        ctx.beginPath()
        ctx.moveTo(a, b)
        ctx.lineTo(a + ux, b + uy)
        ctx.lineTo(a + ux + vx, b + uy + vy)
        ctx.lineTo(a + vx, b + vy)
        ctx.closePath()
        ctx.fillStyle = state.choice
          ? wide
            ? '#134968'
            : '#ea9d4d'
          : (wide ? ['#195066', '#2c3f70', '#23415d'] : ['#bb6a4c', '#df9c55', '#ca8559'])[family % 3]
        ctx.fill()
        ctx.strokeStyle = '#101425'
        ctx.stroke()
        if (!state.choice && drive > 22) {
          ctx.beginPath()
          ctx.moveTo(a + ux * 0.5, b + uy * 0.5)
          ctx.lineTo(a + vx * 0.5, b + vy * 0.5)
          ctx.moveTo(a + vx + ux * 0.5, b + vy + uy * 0.5)
          ctx.lineTo(a + ux + vx * 0.5, b + uy + vy * 0.5)
          ctx.strokeStyle = '#ffdaa96e'
          ctx.stroke()
        }
      }
    } else {
      const m = drive,
        n = second
      const a = Array.from({ length: res }, (_, i) => sin((PI * m * i) / (res - 1))),
        b = Array.from({ length: res }, (_, i) => sin((PI * n * i) / (res - 1)))
      const pulse = cos(time * 3.4)
      for (let y = 0; y < res; y++)
        for (let x = 0; x < res; x++) {
          const raw = a[x] * b[y] - b[x] * a[y]
          const node = exp(-75 * raw * raw),
            shade = 0.47 * raw * pulse,
            idx = 4 * (x + y * res)
          const light = 0.84 + 0.16 * cos(7 * x + 9 * y)
          img.data[idx] = 10 + Math.max(0, shade) * 167 + node * 244 * light
          img.data[idx + 1] = 18 + Math.abs(shade) * 102 + node * 195 * light
          img.data[idx + 2] = 38 + Math.max(0, -shade) * 171 + node * 108 * light
          img.data[idx + 3] = 255
        }
      pen.putImageData(img, 0, 0)
      ctx.drawImage(raster, -side / 2, -side / 2, side, side)
    }
    ctx.restore()
  })
  return () => {
    stop()
    observer.disconnect()
    c.onpointerdown = c.onpointermove = null
  }
}

export default function SketchPlane({ id, paused }: { id: number; paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [choice, pick] = useState(0),
    [drive, set] = useState(id === 6 ? 46 : id === 12 ? 7 : 0.55),
    [second, change] = useState(3),
    [auto, play] = useState(true),
    [reset, clear] = useState(0)
  const params = { choice, drive, second, auto, paused, reset }
  const live = useRef(params)
  live.current = params
  useEffect(() => laboratory(ref.current!, id, () => live.current), [id])
  return (
    <>
      <canvas
        className="math-canvas"
        ref={ref}
        aria-label={id === 12 ? 'Standing wave on a square membrane' : 'Interactive geometric drawing'}
        style={{ cursor: id === 12 ? 'default' : 'grab' }}
      />
      <Controls>
        {id === 1 && (
          <>
            <label>
              Regular polygons
              <select value={choice} onChange={(e) => pick(+e.target.value)}>
                {tilings.map(([p, q], i) => (
                  <option key={i} value={i}>
                    {p} sides · {q} per vertex
                  </option>
                ))}
              </select>
            </label>
            <small>
              Drag through the Poincaré disk. These polygons are congruent in hyperbolic space. The boundary
              lies infinitely far away, so entire rows fit into a thin rim.
            </small>
          </>
        )}
        {id === 2 && (
          <>
            <label>
              Complex map
              <select value={choice} onChange={(e) => pick(+e.target.value)}>
                {['z²', 'exp(z) − 1', '(z − 1) / (z + 1)'].map((n, i) => (
                  <option key={i} value={i}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Blend · {Math.round(drive * 100)}%
              <input
                type="range"
                value={drive}
                step=".01"
                min="0"
                max="1"
                onChange={(e) => {
                  set(+e.target.value)
                  play(false)
                }}
              />
            </label>
            <small>
              Each line travels from z to f(z). Where the complex derivative is finite and nonzero, the local
              angle between the grid lines stays fixed. Drag to pan.
            </small>
          </>
        )}
        {id === 6 && (
          <>
            <label>
              Tile size
              <input type="range" min={16} max={106} value={drive} onChange={(e) => set(+e.target.value)} />
            </label>
            <button aria-pressed={choice === 1} onClick={() => pick(1 - choice)}>
              Separate the two tiles
            </button>
            <small>
              Drag across the tiling. Five families of parallel lines generate these two rhombi. Local motifs
              return, but no translation repeats the entire pattern.
            </small>
          </>
        )}
        {id === 12 && (
          <>
            <label>
              Mode m · {drive}
              <input
                type="range"
                min={1}
                max={14}
                value={drive}
                onChange={(e) => {
                  set(+e.target.value)
                  if (+e.target.value === second) change((second % 14) + 1)
                }}
              />
            </label>
            <label>
              Mode n · {second}
              <input
                type="range"
                min={1}
                max={14}
                value={second}
                onChange={(e) => {
                  change(+e.target.value)
                  if (drive === +e.target.value) set((drive % 14) + 1)
                }}
              />
            </label>
            <small>
              Two modes on a square membrane swap their frequencies along x and y. Their difference creates
              still lines in gold, analogous to sand gathering in Chladni patterns.
            </small>
          </>
        )}
        <div className="math-row">
          <button aria-pressed={auto} onClick={() => play(!auto)}>
            Animate
          </button>
          <button onClick={() => clear(reset + 1)}>Recenter</button>
        </div>
      </Controls>
    </>
  )
}
