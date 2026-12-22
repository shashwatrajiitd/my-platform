import type { LabState } from './studies'
import { context, frames, clamp } from '@/play/hooks'
import {
  correlations,
  score,
  disorder,
  system,
  refract,
  unit,
  vibration,
  trace,
  type Vec,
} from './experimentMath'
const { PI, cos, sin, abs, random, exp } = Math,
  tau = PI * 2
type Brush = CanvasRenderingContext2D
type Draw = (c: Brush, t: number, dt: number, k: number, preview: boolean) => string
const blue = '#70dcff',
  gold = '#ffba6c'
function ray(c: Brush, pts: Vec[], colour: string, line = 1) {
  c.beginPath()
  for (const [x, y] of pts) c.lineTo(x, y)
  c.strokeStyle = colour
  c.lineWidth = line
  c.stroke()
}
function dot(c: Brush, x: number, y: number, r: number, ink: string, glow = false) {
  if (glow) {
    const h = c.createRadialGradient(x, y, 0, x, y, r * 5)
    h.addColorStop(0, ink + 'd5')
    h.addColorStop(0.18, ink + '7a')
    h.addColorStop(1, ink + '00')
    c.fillStyle = h
    c.fillRect(x - 5 * r, y - 5 * r, r * 10, r * 10)
  }
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = ink
  c.fill()
}
function text(c: Brush, s: string, x: number, y: number, ink: string, size = 21) {
  c.textAlign = 'center'
  c.font = size + 'px Plex, monospace'
  c.fillStyle = ink
  c.fillText(s, x, y)
}
function bell({ value, choice }: LabState): Draw {
  const e = correlations(value).map((x) => (choice ? 0 : x)),
    products = [0, 0, 0, 0]
  const history: number[][] = []
  let count = 0
  function measure() {
    const pair: number[] = []
    for (let i = 0; i < 4; i++) {
      const a = random() < 0.5 ? -1 : 1,
        b = random() < (1 + e[i]) / 2 ? a : -a
      products[i] += a * b
      if (i === 0) pair.push(a, b)
    }
    history.unshift(pair)
    history.splice(31)
    count++
  }
  for (let i = 0; i < 300; i++) measure()
  return (c, t, dt) => {
    if (dt > 0) for (let i = 0; i < 3; i++) measure()
    const phase = (t * 0.76) % 1
    for (const side of [-1, 1]) {
      const col = side < 0 ? blue : gold
      c.save()
      c.translate(181 * side, -48)
      for (let j = 0; j < 6; j++) {
        c.beginPath()
        c.ellipse(0, 0, 58 + j * 4, 58 + j * 4, 0, 0, tau)
        c.strokeStyle = col + (j === 0 ? 'ce' : '19')
        c.lineWidth = j === 0 ? 2 : 1
        c.stroke()
      }
      c.rotate(side < 0 ? 0 : (-value * PI) / 180)
      ray(
        c,
        [
          [-58, 0],
          [58, 0],
        ],
        col,
        3,
      )
      c.restore()
      text(c, side < 0 ? 'A  ·  0°' : 'B  ·  ' + value + '°', 181 * side, -151, col)
      ray(
        c,
        [
          [0, -48],
          [side * 181, -48],
        ],
        col + '55',
      )
      dot(c, 181 * side * phase, -48, 5, col, true)
    }
    dot(c, 0, -48, 7, '#ffffff', true)
    for (let j = 0; j < 31; j++)
      for (let i = 0; i < 2; i++) {
        const h = history[j][i]
        dot(c, (15 - j) * 15, 89 + i * 27, 4.8, h > 0 ? gold : blue)
      }
    text(
      c,
      'CHSH   ' + (score(products) / count).toFixed(3) + '     /     ideal  ' + score(e).toFixed(3),
      0,
      174,
      '#e0e3ec',
      20,
    )
    return (count * 4).toLocaleString('en-US') + ' pairs · Latest A and B outcomes shown by color'
  }
}
function gravity({ value, choice }: LabState): Draw {
  const { q, advance } = system(value, !!choice)
  const tracks: Vec[][] = [[], [], []]
  let time = 0
  function run(dt: number) {
    for (let n = 0; n < Math.ceil(dt / 0.00055); n++) {
      advance(0.00055)
      if (n % 8 === 0)
        tracks.forEach((ls, i) => {
          ls.push([q[2 * i], q[2 * i + 1]])
        })
      time += 0.00055
    }
    for (const a of tracks) a.splice(0, Math.max(0, a.length - 730))
  }
  return (c, _, dt, __, preview) => {
    if (!time) run(preview ? 1.86 : 0.86)
    run(dt * 0.76)
    const scale = 235 / Math.max(1, ...q.map((v, i) => abs(v) * (i % 2 ? 1.29 : 1)))
    c.save()
    c.scale(scale, scale)
    tracks.forEach((a, i) => {
      const ink = [gold, blue, '#db93ff'][i]
      for (let s = 0; s < 20; s++) {
        const pts = a.slice((s * a.length) / 20, ((s + 1) * a.length) / 20 + 1)
        c.globalAlpha = (s + 1) / 20
        c.shadowColor = ink
        c.shadowBlur = 7
        ray(c, pts, ink, 2.4 / scale)
      }
      c.shadowBlur = 0
      dot(c, q[2 * i], q[2 * i + 1], ((i === 2 ? Math.sqrt(value) : 1) * 9) / scale, ink, true)
      dot(c, q[2 * i], q[2 * i + 1], 4 / scale, '#fff')
    })
    c.restore()
    return 't = ' + time.toFixed(2) + ' · Relative masses 1, 1, ' + value.toFixed(2)
  }
}
function gas({ choice, value }: LabState): Draw {
  const particles = Array.from({ length: value }, () => [
    random() * 0.5,
    random(),
    (random() - 0.5) * 0.48,
    (random() - 0.5) * 0.78,
  ])
  const fold = (a: number) => 1 - abs((((a % 2) + 2) % 2) - 1)
  let t = 0
  return (c, _, dt, __, preview) => {
    if (preview) t = 3.2
    t += dt
    let count = 0
    c.strokeStyle = '#42758a'
    c.lineWidth = 2
    c.strokeRect(-284, -146, 568, 268)
    c.setLineDash(choice ? [] : [3, 7])
    ray(
      c,
      [
        [0, -146],
        [0, 122],
      ],
      choice ? '#9ab8c5' : '#9ab8c56a',
      2,
    )
    c.setLineDash([])
    for (const [x, y, u, v] of particles) {
      const a = choice ? 0.5 * fold(2 * (x + t * u)) : fold(x + t * u),
        b = fold(y + t * v)
      if (a < 0.5) count++
      dot(c, (a - 0.5) * 556, b * 256 - 140, 2.55, u > 0 ? gold : blue)
    }
    text(c, String(count), -142, -166, blue)
    text(c, String(value - count), 142, -166, blue)
    const s = disorder(count / value)
    text(c, 'S / N kᵦ  =  ' + s.toFixed(3) + '     ·     ln 2  ≈  0.693', 0, 172, '#fff')
    return choice ? 'Left half confined' : 'Free expansion · ' + value + ' particles'
  }
}
function sand({ value: m, choice }: LabState, disc: boolean): Draw {
  const n = 12500,
    grain = new Float32Array(n * 2)
  const size = 220,
    field = new Float32Array(size * size)
  for (let j = 0; j < n; j++) {
    const t = random() * tau,
      r = 0.499 * Math.sqrt(random())
    grain[2 * j] = disc ? 0.5 + r * cos(t) : random()
    grain[2 * j + 1] = disc ? 0.5 + r * sin(t) : random()
  }
  const tex = document.createElement('canvas')
  tex.width = tex.height = size
  const brush = tex.getContext('2d')!,
    image = brush.createImageData(size, size)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = i / size,
        y = j / size,
        k = j * size + i
      if (disc && Math.hypot(x - 0.5, y - 0.5) > 0.5) continue
      const u = vibration(x, y, m, disc, choice)
      field[k] = abs(u)
      image.data.set([u < 0 ? 56 : 173, 125, u < 0 ? 223 : 47, 255 * abs(u)], 4 * k)
    }
  brush.putImageData(image, 0, 0)
  function iteration() {
    for (let i = 0; i < n * 2; i += 2) {
      const x = grain[i],
        y = grain[i + 1]
      const u =
        field[Math.min(size - 1, Math.floor(x * size)) + size * Math.min(size - 1, Math.floor(y * size))]
      const amp = 0.00055 + 0.049 * u
      const a = x + (random() - 0.5) * amp,
        b = y + (random() - 0.5) * amp
      if (a > 0 && b > 0 && a < 1 && b < 1 && (!disc || Math.hypot(a - 0.5, b - 0.5) < 0.5)) {
        grain[i] = a
        grain[i + 1] = b
      }
    }
  }
  let first = true
  return (c, t, dt, scale, preview) => {
    const side = 402
    c.strokeStyle = '#94a0bc80'
    c.lineWidth = 1
    if (disc) {
      c.beginPath()
      c.arc(0, 0, side / 2, 0, tau)
      c.stroke()
    } else c.strokeRect(-201, -201, side, side)
    if (disc && choice) {
      c.globalAlpha = 0.74 + 0.22 * cos(3 * t)
      c.drawImage(tex, -201, -201, side, side)
      c.globalAlpha = 1
    } else {
      const steps = first ? (preview ? 110 : 1) : Math.ceil(dt * 120)
      first = false
      for (let i = 0; i < steps; i++) iteration()
      const d = clamp(1 / scale, 1.2, 2.3)
      c.fillStyle = disc ? '#ffe3a5c2' : '#a0e6ffd5'
      for (let i = 0; i < n * 2; i += 2)
        c.fillRect((grain[i] - 0.5) * side, (grain[i + 1] - 0.5) * side, d, d)
    }
    return disc
      ? 'Angular mode ' + m + ' · Three radial bands'
      : 'Mode (' + m + ', 1) · ' + n.toLocaleString('en-US') + ' grains'
  }
}
function optics({ choice, value }: LabState): Draw {
  const a = (value * PI) / 180
  const shape: Vec[] =
    choice === 1
      ? [
          [0, -174],
          [184, 146],
          [-184, 146],
        ]
      : [
          [-104, -103],
          [104, -103],
          [185, -22],
          [0, 174],
          [-185, -22],
        ]
  return (c, t) => {
    c.globalCompositeOperation = 'lighter'
    if (choice === 0) {
      const u: Vec = [sin(a), cos(a)],
        profile: Vec[] = []
      for (let j = -420; j <= 420; j++) {
        const w = 0.026 * j + t * 0.72,
          s = 0.039 * j - t * 0.54
        const z = -78 + 15 * sin(w) + 5 * sin(s)
        const n = unit(-0.39 * cos(w) - 0.195 * cos(s), 1)
        const h = refract(u, n, 1 / 1.33).dir
        profile.push([j, z])
        ray(
          c,
          [
            [j - 500 * u[0], z - 500 * u[1]],
            [j, z],
            [j + 780 * h[0], z + 780 * h[1]],
          ],
          '#278bdb84',
          0.76,
        )
      }
      ray(c, profile, blue, 1.7)
    } else {
      const angle = choice === 1 ? a - 0.39 : a + PI * 0.5
      const u: Vec = [cos(angle), sin(angle)]
      const vertex = shape[0]
      ray(c, [...shape, vertex], '#d2e5ffbf', 1.6)
      c.fillStyle = '#719cdf16'
      c.fill()
      for (let j = 0; j < 95; j++) {
        const s = j / 94
        const n = choice === 1 ? 1.46 + 0.064 * s : 2.412 + 0.048 * s
        for (let k = 0; k < 5; k++) {
          const off = (k - 2) * 4.4
          const pts = trace([-800 * u[0] - off * u[1], -800 * u[1] + off * u[0]], u, shape, n)
          ray(c, pts, 'hsla(' + Math.floor(s * 275) + ',100%,56%,.088)', 1.15)
        }
      }
    }
    c.globalCompositeOperation = 'source-over'
    return [
      'Refraction through a moving interface',
      'Dispersive glass · Spectral spread exaggerated',
      'Facets · Total internal reflection',
    ][choice]
  }
}

function condensate({ value, choice }: LabState, lattice: boolean): Draw {
  const tex = document.createElement('canvas')
  const res = 300
  tex.width = tex.height = res
  const brush = tex.getContext('2d')!,
    image = brush.createImageData(res, res)
  const spacing = 0.39 / Math.sqrt(value + 0.08)
  const sites: Vec[] = []
  if (lattice) {
    for (let i = -5; i < 6; i++)
      for (let j = -5; j < 6; j++) {
        const x = (i + (j % 2) * 0.5) * spacing,
          y = j * spacing * 0.866
        if (Math.hypot(x, y) < 0.9) sites.push([x, y])
      }
  } else if (choice) {
    sites.push([0.33, 0], [-0.33, 0])
  }
  if (sites.length) {
    for (let j = 0; j < res; j++)
      for (let i = 0; i < res; i++) {
        const x = (i / res - 0.5) * 2,
          y = (j / res - 0.5) * 2
        let density = 1 - x * x - y * y,
          angle = 0
        if (density <= 0) continue
        for (const [a, b] of sites) {
          const r = (a - x) ** 2 + (b - y) ** 2
          density *= r / (r + (lattice ? 0.0018 : 0.006))
          angle += Math.atan2(y - b, x - a)
        }
        const h = Math.sqrt(density)
        image.data.set(
          lattice && !choice
            ? [200 * h * h, 228 * h, 255 * h ** 0.48, h * 355]
            : [0, 2.1, 4.2].map((d) => (165 + 88 * cos(angle + d)) * h).concat(300 * h),
          4 * (j * res + i),
        )
      }
    brush.putImageData(image, 0, 0)
  }
  return (c, t) => {
    if (!sites.length) {
      const shift = 0.54 * sin(t * 0.62)
      for (let j = 0; j < res; j++)
        for (let i = 0; i < res; i++) {
          const x = (i / res - 0.5) * 2,
            y = (j / res - 0.5) * 2
          const a = exp(-6 * ((x + shift) ** 2 + y * y)),
            b = exp(-6 * ((x - shift) ** 2 + y * y))
          const d = Math.sqrt(Math.max(0, a * a + b * b + 2 * a * b * cos(2 * value * x + t * 0.8)))
          const k = 4 * (j * res + i)
          image.data[k] = 148 * d
          image.data[k + 1] = 104 * d * d
          image.data[k + 2] = 300 * d
          image.data[k + 3] = 630 * d
        }
      brush.putImageData(image, 0, 0)
    } else c.rotate(t * (lattice ? value * 0.27 : value * 0.028))
    c.drawImage(tex, -211, -211, 422, 422)
    return sites.length
      ? sites.length + ' cores · ' + (lattice && !choice ? 'Density' : 'Phase winding')
      : 'Matter-wave interference · Two coherent packets'
  }
}
function make(id: number, state: LabState): Draw {
  switch (id) {
    case 1:
      return bell(state)
    case 4:
    case 15:
      return sand(state, id === 4)
    case 5:
      return gravity(state)
    case 8:
      return gas(state)
    case 9:
      return optics(state)
    case 7:
    case 12:
      return condensate(state, id === 12)
    default:
      throw new Error('Unknown physics study')
  }
}
export function render(
  canvas: HTMLCanvasElement,
  caption: HTMLElement,
  id: number,
  settings: () => LabState,
) {
  let last: LabState | undefined,
    t = 0,
    prev = 0,
    width = 0,
    height = 0,
    draw: Draw
  return frames((now) => {
    const state = settings()
    const updated = last?.value !== state.value || last.choice !== state.choice
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h || (!updated && (state.paused || now - prev < 0.025) && width === w && height === h)) return
    if (updated) {
      t = 0
      draw = make(id, state)
    }
    const dt = state.paused ? 0 : clamp(now - prev, 0, 0.065)
    last = state
    width = w
    height = h
    prev = now
    t += dt
    const { ctx: c } = context(canvas)
    c.clearRect(0, 0, w, h)
    const scale = Math.min(w / 660, (h - (w < 580 ? 120 : 175)) / 445)
    c.save()
    c.translate(w / 2, h / 2 + (w < 580 ? 18 : 29))
    c.scale(Math.max(scale, 0.14), Math.max(scale, 0.14))
    const s = draw(c, t, dt, Math.max(0.14, scale), updated && state.paused)
    if (caption.textContent !== s) caption.textContent = s
    c.restore()
  })
}
