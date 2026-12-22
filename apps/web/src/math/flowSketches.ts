import { clamp } from './chaosStage'

export type SketchState = {
  paused: boolean
  rate: number
  choice: number
  version: number
  level: number
  automatic: boolean
  reflect: (value: number) => void
}
export const rules = [
  { name: 'Conway’s Life', birth: [3], survival: [2, 3] },
  { name: 'HighLife', birth: [3, 6], survival: [2, 3] },
  { name: 'Seeds', birth: [2], survival: [] },
]

// Each signal is transformed by a pair of bounded nonlinear units.
// Their sum in feature space supplies a linear decision rule.
export function feature(x: number) {
  return Math.tanh(5 * (x + 0.46)) - Math.tanh(5 * (x - 0.46)) - 1
}

function neural(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  { level, rate, automatic, reflect }: SketchState,
) {
  const mix = automatic ? 0.5 - 0.5 * Math.cos(t * 0.53) : level
  if (automatic) reflect(mix)
  const bias = rate
  const zoom = Math.min(w * 0.41, h * 0.35)
  const project = (x: number, y: number) => [
    (x * (1 - mix) + feature(x) * mix) * zoom + w * 0.5,
    h * 0.5 - (y * (1 - mix) + feature(y) * mix) * zoom,
  ]
  const score = (x: number, y: number) => feature(x) + feature(y) - bias
  ctx.clearRect(0, 0, w, h)
  const drawLine = (u: number, reverse: boolean) => {
    ctx.beginPath()
    for (let i = -64; i <= 64; i++) {
      const v = i / 64
      const [x, y] = reverse ? project(u, v) : project(v, u)
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(156,173,231,.16)'
  ctx.lineWidth = 1
  for (let i = -12; i <= 12; i++) {
    drawLine(i / 12, false)
    drawLine(i / 12, true)
  }
  // The boundary intersects each ray from the origin once before projection.
  ctx.save()
  ctx.lineWidth = 2.3
  ctx.strokeStyle = '#f5f4ff'
  ctx.shadowColor = '#7eb7ff'
  ctx.shadowBlur = 14
  ctx.beginPath()
  for (let k = 0; k <= 360; k++) {
    const a = (k * Math.PI) / 180,
      cos = Math.cos(a),
      sin = Math.sin(a)
    let lo = 0,
      hi = 1.7
    for (let j = 0; j < 12; j++) {
      const r = (lo + hi) / 2
      if (score(cos * r, sin * r) > 0) lo = r
      else hi = r
    }
    const [x, y] = project(cos * lo, sin * lo)
    ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.stroke()
  ctx.restore()
  let correct = 0
  for (let i = 0; i < 1250; i++) {
    const inner = i % 2 === 0,
      a = i * 2.399963
    const r = (inner ? 0.09 : 0.63) + 0.36 * (0.5 + 0.5 * Math.sin(i * 12.07222))
    const u = r * Math.cos(a),
      v = r * Math.sin(a)
    const [x, y] = project(u, v)
    const right = score(u, v) > 0 === inner
    if (right) correct++
    ctx.fillStyle = inner ? '#6ceae4bb' : '#ff9a67b0'
    ctx.beginPath()
    ctx.arc(x, y, right ? 1.7 : 3.2, 0, Math.PI * 2)
    ctx.fill()
    if (!right) {
      ctx.strokeStyle = 'white'
      ctx.stroke()
    }
  }
  return (
    'Embedding ' + Math.round(mix * 100) + '% · ' + (correct / 12.5).toFixed(1) + '% classified correctly'
  )
}

function life(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const width = 125,
    height = 85,
    size = width * height
  let cells = new Uint8Array(size),
    buffer = cells.slice(),
    age = buffer.slice(),
    generation = 0
  let clock = 0,
    last = '',
    step = 0.5
  function seed() {
    for (let j = 0; j < size; j++) cells[j] = Math.random() < 0.24 ? 1 : 0
    age.fill(0)
    generation = 0
  }
  function tick(rule: (typeof rules)[0]) {
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const i = y * width + x
        let n = 0
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if (dx || dy) n += cells[((y + dy + height) % height) * width + ((x + dx + width) % width)]
          }
        buffer[i] = Number((cells[i] ? rule.survival : rule.birth).includes(n))
        age[i] = buffer[i] ? Math.min(age[i] + 1, 20) : 0
      }
    const temp = cells
    cells = buffer
    buffer = temp
    generation++
  }
  function paint(e: PointerEvent) {
    const b = canvas.getBoundingClientRect()
    const x = Math.floor(((e.clientX - b.x) / b.width) * width),
      y = Math.floor(((e.clientY - b.y) / b.height) * height)
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        if (i === 0 || j === 0) cells[((y + j + height) % height) * width + ((x + i + width) % width)] = 1
      }
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    paint(e)
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) paint(e)
  }
  return (w: number, h: number, dt: number, ui: SketchState) => {
    const key = ui.choice + '/' + ui.version
    if (key !== last) {
      seed()
      last = key
    }
    clock += dt * ui.rate
    if (clock >= 1 || step !== ui.level) {
      clock %= 1
      step = ui.level
      tick(rules[ui.choice])
    }
    const dx = w / width,
      dy = h / height
    ctx.clearRect(0, 0, w, h)
    let alive = 0
    for (let i = 0; i < size; i++)
      if (cells[i]) {
        alive++
        ctx.fillStyle = age[i] < 2 ? '#ffcf7b' : age[i] < 5 ? '#fb7752' : age[i] < 10 ? '#9d77fc' : '#4254ad'
        ctx.fillRect((i % width) * dx, Math.floor(i / width) * dy, dx * 0.81, dy * 0.81)
      }
    return 'Generation ' + generation + ' · ' + alive.toLocaleString('en-US') + ' cells'
  }
}

function flow(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const w = 288,
    h = 192,
    n = w * h
  const tmp = document.createElement('canvas')
  tmp.width = w
  tmp.height = h
  const screen = tmp.getContext('2d')!,
    pixels = screen.createImageData(w, h)
  const array = () => new Float32Array(n)
  // Velocity followed by two independent dyes. A projection step removes
  // divergence after semi-Lagrangian advection and external impulses.
  let a = [array(), array(), array(), array()],
    b = a.map(array),
    p = array(),
    next = array()
  const div = array(),
    curl = array()
  function add(cx: number, cy: number, u: number, v: number, dye: number) {
    for (let y = Math.max(1, Math.floor(cy) - 9); y < Math.min(h - 1, cy + 10); y++)
      for (let x = Math.max(1, Math.floor(cx) - 9); x < Math.min(w - 1, cx + 10); x++) {
        const i = y * w + x,
          dx = x - cx,
          dy = y - cy,
          g = Math.exp(-(dx * dx + dy * dy) * 0.105)
        a[0][i] += (u - 0.4 * dy) * g
        a[1][i] += (v + 0.4 * dx) * g
        a[dye + 2][i] = Math.min(1.45, a[dye + 2][i] + g * 0.75)
      }
  }
  function advance(t: number, strength: number) {
    for (let j = 0; j < 4; j++) {
      const angle = t * 0.73 + (j * Math.PI) / 2
      const x = w * 0.5 + w * 0.22 * Math.cos(angle),
        y = h * 0.5 + h * 0.22 * Math.sin(angle * 2.35)
      add(x, y, -Math.sin(3 * angle) * strength, Math.cos(angle * 2 + t * 0.34) * strength, j % 2)
    }
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = x + y * w
        const u = clamp(x - a[0][i], 0, w - 1.01),
          v = clamp(y - a[1][i], 0, h - 1.01)
        const j = Math.floor(u) + Math.floor(v) * w
        const fx = u % 1,
          fy = v % 1
        for (let k = 0; k < 4; k++) {
          const z = a[k]
          const top = (1 - fx) * z[j] + fx * z[j + 1]
          const bottom = (1 - fx) * z[j + w] + fx * z[j + w + 1]
          b[k][i] = ((1 - fy) * top + fy * bottom) * (k < 2 ? 0.989 : 0.985)
        }
      }
    // Restore small vortices dissipated by bilinear advection. Confinement
    // pushes perpendicular to the gradient of the absolute local curl.
    for (let i = w + 1; i < n - w - 1; i++)
      curl[i] = 0.5 * (b[1][i + 1] - b[1][i - 1] - b[0][i + w] + b[0][i - w])
    for (let i = w + 1; i < n - w - 1; i++) {
      const gx = Math.abs(curl[i + 1]) - Math.abs(curl[i - 1]),
        gy = Math.abs(curl[i + w]) - Math.abs(curl[i - w])
      const push = (0.56 * curl[i]) / Math.sqrt(gx * gx + gy * gy + 0.00001)
      b[0][i] = clamp(b[0][i] + push * gy, -5, 5)
      b[1][i] = clamp(b[1][i] - push * gx, -5, 5)
    }
    for (let i = w + 1; i < n - w - 1; i++)
      div[i] = 0.5 * (b[0][i + 1] - b[0][i - 1] + b[1][i + w] - b[1][i - w])
    p.fill(0)
    for (let k = 0; k < 12; k++) {
      for (let y = 1; y < h - 1; y++)
        for (let x = 1; x < w - 1; x++) {
          const i = x + y * w
          next[i] = 0.25 * (p[i - 1] + p[i + 1] + p[i - w] + p[i + w] - div[i])
        }
      const swap = p
      p = next
      next = swap
    }
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = x + y * w
        b[0][i] -= 0.5 * (p[i + 1] - p[i - 1])
        b[1][i] -= 0.5 * (p[i + w] - p[i - w])
      }
    const swap = a
    a = b
    b = swap
  }
  let lastX = 0,
    lastY = 0,
    version = -1,
    dye = 0,
    clock = 0,
    elapsed = 0
  function stir(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    const x = (w * (e.clientX - rect.x)) / rect.width,
      y = (h * (e.clientY - rect.y)) / rect.height
    const down = e.type === 'pointerdown'
    if (down) dye = 1 - dye
    add(x, y, down ? 0 : clamp(x - lastX, -5, 5), down ? 0 : clamp(y - lastY, -5, 5), dye)
    lastX = x
    lastY = y
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    stir(e)
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) stir(e)
  }
  return (width: number, height: number, dt: number, ui: SketchState) => {
    if (ui.version !== version) {
      for (const f of a) f.fill(0)
      if (version === -1) for (let j = 0; j < 47; j++) advance(j / 36, ui.rate)
      version = ui.version
    }
    clock += dt * 42
    while (clock > 1) {
      elapsed += 1 / 36
      advance(elapsed + 47 / 36, ui.rate)
      clock--
    }
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(a[2][i]),
        s = Math.sqrt(a[3][i]),
        m = 0.36 * Math.sqrt(r * s)
      const light =
        i < w || i >= n - w
          ? 0
          : Math.min(1, 2 * Math.abs(a[2][i - w] - a[2][i + w] + a[3][i + 1] - a[3][i - 1]))
      pixels.data[i * 4] = 5 + 163 * r + 18 * s + 100 * m + 118 * light
      pixels.data[i * 4 + 1] = 6 + 31 * r + 113 * s + 64 * m + 144 * light
      pixels.data[i * 4 + 2] = 9 + 44 * r + 200 * s + 78 * m + 90 * light
      pixels.data[i * 4 + 3] = 255
    }
    screen.putImageData(pixels, 0, 0)
    ctx.drawImage(tmp, 0, 0, width, height)
    return 'Drag to stir · Two dyes'
  }
}

export function renderSketch(
  id: number,
  canvas: HTMLCanvasElement,
  label: HTMLSpanElement,
  ui: () => SketchState,
) {
  const ctx = canvas.getContext('2d')!
  const frame = id === 7 ? flow(canvas, ctx) : id === 8 ? life(canvas, ctx) : null
  let raf = 0,
    prev = performance.now(),
    time = 0
  function draw(now: number) {
    const dt = ui().paused || document.hidden ? 0 : clamp((now - prev) / 1000, 0, 0.05)
    prev = now
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      dpr = Math.min(window.devicePixelRatio, 2)
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    time += dt
    const readout = frame ? frame(w, h, dt, ui()) : neural(ctx, w, h, time, ui())
    if (readout !== label.textContent) label.textContent = readout
    raf = requestAnimationFrame(draw)
  }
  raf = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(raf)
    canvas.onpointerdown = canvas.onpointermove = null
  }
}
