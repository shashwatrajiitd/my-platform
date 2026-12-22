import {
  chartX,
  clamp,
  diagonal,
  divisor,
  exact,
  integerCount,
  jumps,
  left,
  partial,
  primesSide,
  right,
  samples,
  sieve,
  smooth,
  spiralSide,
  spiralX,
  spiralY,
  zeros,
  zeta,
} from './zetaMath'
import { project, relief, type Projection } from './zetaTerrain'

type Brush = CanvasRenderingContext2D
const tau = 2 * Math.PI
const gold = '#ffd789'
const primeLimit = primesSide * primesSide
const glyph = 48
const firstPrime = Array.from({ length: integerCount }, (_, i) => i + 1).filter((n) => !divisor[n])

function halo(ctx: Brush, x: number, y: number, r: number, tint: string) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, tint)
  gradient.addColorStop(0.3, tint + '62')
  gradient.addColorStop(1, tint + '00')
  ctx.fillStyle = gradient
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}
function dot(ctx: Brush, x: number, y: number, r: number, tint: string) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.fillStyle = tint
  ctx.fill()
}
function label(
  ctx: Brush,
  text: string,
  x: number,
  y: number,
  tint: string,
  size = 11,
  align: CanvasTextAlign = 'center',
) {
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.font = size + 'px Plex, monospace'
  ctx.fillStyle = tint
  ctx.shadowColor = '#000'
  ctx.shadowBlur = 5
  ctx.fillText(text, x, y)
  ctx.shadowBlur = 0
}

export function numberAtlas() {
  const atlas = document.createElement('canvas')
  atlas.width = primesSide * glyph
  atlas.height = primesSide * 24
  const ctx = atlas.getContext('2d')!
  ctx.font = '600 17px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let n = 1; n <= primeLimit; n++) {
    ctx.fillStyle = divisor[n] ? '#71e8e5' : '#fff8cd'
    ctx.fillText(
      String(n),
      (((n - 1) % primesSide) + 0.5) * glyph,
      (Math.floor((n - 1) / primesSide) + 0.5) * 24,
    )
  }
  return atlas
}

// Each composite disappears on its least-prime-factor pass. Survivors
// retain their identities as the rectangular array winds onto the lattice.
export function numbers(
  ctx: Brush,
  atlas: HTMLCanvasElement,
  w: number,
  h: number,
  clock: number,
  pass: number,
  morph: number,
  scale: number,
  trace: boolean,
) {
  const spread = smooth(morph),
    pull = smooth(morph * 1.8)
  const rowWidth = w < 560 ? 39 : 71
  const rows = Math.ceil(primeLimit / rowWidth)
  const spacing = w / rowWidth,
    step = Math.max(h / rows, spacing * 0.56)
  const cell = (Math.min(w * 0.93, h * 0.79) / spiralSide) * scale
  const cx = w / 2,
    cy = h * 0.5
  const radius = Math.max(w, h) * 0.59
  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
  bg.addColorStop(0, '#2a190a')
  bg.addColorStop(0.46, '#100d09')
  bg.addColorStop(1, '#020305')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
  const amount = clamp(Math.floor(pass), 0, sieve.length)
  const crossing = sieve[amount] ?? 0
  const cutoff = sieve[amount - 1] ?? 0
  const tail = smooth((pass - amount) * 3.4)
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  glow.addColorStop(0, '#ffd444ab')
  glow.addColorStop(1, '#f5740000')
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  let visible = 0
  function particle(n: number) {
    const d = divisor[n]
    if (d !== 0 && d <= cutoff) return
    const decay = d > 0 && d === crossing ? 1 - tail : 1
    if (decay < 0.01) return
    visible++
    const col = (n - 1) % rowWidth,
      row = Math.floor((n - 1) / rowWidth)
    const u = (col - (rowWidth - 1) * 0.5) * spacing
    const v = (row - (rows - 1) * 0.5) * step
    const depth = 1.4 + (v / h) * 0.85 + 0.19 * Math.cos((2.4 * u) / w + 0.25 * clock)
    const ax = u * depth - 12 * Math.sin(clock * 0.34) + v * 0.19
    const ay = v * depth * 0.85 + (0.44 * u * u) / w + 40 * Math.sin((u / w) * 6 + clock * 0.28)
    const q = n > primeLimit ? 1 : spread
    const a = n > primeLimit ? smooth((morph - 0.45) * 3.7 - n / integerCount) : 1
    if (a < 0.01) return
    const px = cx + ax * (1 - q) + spiralX[n] * cell * q,
      py = cy + ay * (1 - q) - spiralY[n] * cell * q
    if (px < -36 || px > w + 36 || py < -18 || py > h + 18) return
    const onDiagonal = trace && spread > 0.97 && spiralY[n] === spiralX[n] * diagonal.slope + diagonal.offset
    const size = Math.max(0.85, cell * (onDiagonal ? 0.51 : 0.34))
    const light = 0.79 + 0.19 * Math.cos(n * 1.73 + clock)
    const strength = decay * a * light
    const sz = spacing * depth
    if (!d) {
      ctx.globalAlpha = strength * 0.84
      ctx.save()
      ctx.translate(px, py)
      const r = (1 - pull) * sz * 0.95 + pull * size * 3.2
      ctx.scale(r, r)
      ctx.fillStyle = glow
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
    if (pull > 0.03 && !d) {
      ctx.globalAlpha = a * pull
      dot(ctx, px, py, size, onDiagonal ? '#fffaff' : '#ffdb8a')
    }
    if (pull < 0.99 && n <= primeLimit) {
      ctx.globalAlpha = clamp((1 - pull) * strength * (d ? (d === crossing ? 1 : 0.5) : 1.3))
      const sw = sz * 0.96,
        sh = sw / 2
      ctx.drawImage(
        atlas,
        ((n - 1) % primesSide) * glyph,
        Math.floor((n - 1) / primesSide) * 24,
        glyph,
        24,
        px - sw / 2,
        py - sh / 2,
        sw,
        sh,
      )
    }
  }
  if (morph === 0) {
    for (let n = 1; n <= primeLimit; n++) particle(n)
  } else firstPrime.forEach(particle)
  if (trace && spread > 0.97) {
    const offset = diagonal.offset,
      half = (spiralSide - 1) / 2,
      slope = diagonal.slope
    const bound = (x: number) => clamp(slope * x + offset, -half, half)
    const y0 = bound(-half),
      y1 = bound(half)
    ctx.globalAlpha = smooth((morph - 0.87) * 9)
    ctx.beginPath()
    ctx.moveTo(cx + slope * (y0 - offset) * cell, cy - y0 * cell)
    ctx.lineTo(cx + slope * (y1 - offset) * cell, cy - y1 * cell)
    ctx.lineWidth = cell * 0.85
    ctx.strokeStyle = '#61eef376'
    ctx.stroke()
    ctx.lineWidth = 1
    ctx.strokeStyle = '#93ffff'
    ctx.stroke()
  }
  ctx.restore()
  return morph === 0
    ? visible.toLocaleString('en-US') + ' remaining'
    : firstPrime.length.toLocaleString('en-US') + ' primes'
}

// Interpolate elevation at the same grid locations used by the renderer.
// A true zero falls between adjacent samples of the triangulated surface.
const pins = zeros.slice(0, 10).map((t) => {
  const start = Math.floor(t * 20) / 20
  const elevation = (t: number) => {
    const z = zeta(0.5, t)
    return relief(Math.hypot(z.real, z.imag))
  }
  return elevation(start) * (1 - (t - start) * 20) + elevation(start + 0.05) * (t - start) * 20
})
export function overlay(ctx: Brush, w: number, h: number, p: Projection, selected: number, clock: number) {
  const flat = p.tilt < 0.035
  if (flat) {
    const frequency = p.span > 26 ? 5 : p.span > 8 ? 2 : 1
    for (let i = 0; i <= 50; i += frequency) {
      const x = project(p, w, h, i, p.sigma, 0).x
      if (x > 34 && x < w - 20) label(ctx, String(i), x, h - 96, '#fffee8', 10)
    }
    for (let i = -3; i <= 4; i++) {
      const y = project(p, w, h, p.center, i, 0).y
      if (y > 98 && y < h - 112) label(ctx, String(i), 18, y, '#fffee8', 10)
    }
    if (h > 345) label(ctx, 'Im →', 24, h - 96, gold, 10)
    if (h > 380) label(ctx, 'Re ↓', 22, 82, gold, 10)
  }
  const d = project(p, w, h, 0, 1, relief(1e6))
  if (flat && d.x > 0 && d.x < w && d.y > 0 && d.y < h) {
    dot(ctx, d.x, d.y, 4, '#fff')
    label(ctx, 'Pole', d.x + 12, d.y - 14, 'white', 11, 'left')
  }
  for (let i = 0; i < 10; i++) {
    const pos = project(p, w, h, zeros[i], 0.5, pins[i])
    const { x, y } = pos
    if (x < 0 || x > w || y < 0 || y > h) continue
    const here = i === selected
    if (p.line < 0.8 && !flat) continue
    const rad = here ? 6 : 3
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    halo(ctx, x, y, rad * 3.2, gold)
    dot(ctx, x, y, rad * 0.55, '#ffedca')
    ctx.beginPath()
    ctx.arc(x, y, rad + 1.4 + Math.sin(clock * 2), 0, tau)
    ctx.lineWidth = 1
    ctx.strokeStyle = '#fff7c9'
    ctx.stroke()
    ctx.restore()
    if (here) {
      const dx = x > w * 0.68 ? -16 : 16
      ctx.beginPath()
      ctx.moveTo(x, y - 12)
      ctx.lineTo(x, y - 52)
      ctx.lineTo(x + dx, y - 64)
      ctx.strokeStyle = '#ffedcaab'
      ctx.stroke()
      label(
        ctx,
        'γ' + (i + 1) + ' ≈ ' + zeros[i].toFixed(5),
        x + dx,
        y - 76,
        '#ffedca',
        12,
        dx < 0 ? 'right' : 'left',
      )
    }
  }
}

export function chart(ctx: Brush, w: number, h: number, count: number, probe: number) {
  const x0 = w < 600 ? 30 : w * 0.08,
    x1 = w - (w < 600 ? 15 : x0)
  const y0 = Math.min(145, h * 0.27),
    y1 = h - Math.min(133, h * 0.29)
  const x = (n: number) => x0 + ((n - left) / (right - left)) * (x1 - x0)
  const y = (v: number) => y0 + ((3 - v) * (y1 - y0)) / 9
  const pad = w < 600 ? 10 : 5
  ctx.font = '10px Plex,monospace'
  ctx.lineWidth = 1
  for (let i = -6; i <= 3; i++) {
    ctx.beginPath()
    ctx.moveTo(x0, y(i))
    ctx.lineTo(x1, y(i))
    ctx.strokeStyle = i === 0 ? '#fff4' : '#ffffff12'
    ctx.stroke()
    if (i % 2 === 0) label(ctx, String(i), x0 - 12, y(i), '#d8d9e0aa', 10)
  }
  for (let i = 10; i <= right; i += pad) {
    ctx.beginPath()
    ctx.moveTo(x(i), y0)
    ctx.lineTo(x(i), y1)
    ctx.strokeStyle = '#ffffff15'
    ctx.stroke()
    label(ctx, String(i), x(i), y1 + 12, '#d8d9e0aa', 10)
  }
  const curve = partial(count)
  const marked = clamp(Math.round(((probe - left) / (right - left)) * samples), 0, samples)
  const at = chartX(marked),
    actual = exact(at) - at
  // Plot the exact staircase as linear segments (the −x trend slopes down)
  // separated by vertical jumps at all prime powers.
  ctx.beginPath()
  let total = 0
  for (const jump of jumps) {
    if (jump.x === left) ctx.moveTo(x0, y(total - left))
    if (jump.x >= left) {
      ctx.lineTo(x(jump.x), y(total - jump.x))
      ctx.lineTo(x(jump.x), y(total + jump.size - jump.x))
    }
    total += jump.size
  }
  ctx.lineTo(x1, y(total - right))
  ctx.lineWidth = 1.65
  ctx.strokeStyle = '#86d6f3'
  ctx.stroke()
  ctx.beginPath()
  for (let i = 0; i <= samples; i++) ctx.lineTo(x(chartX(i)), y(curve[i]))
  ctx.lineWidth = w > 700 ? 1.9 : 1.15
  ctx.strokeStyle = gold
  ctx.shadowBlur = 9
  ctx.shadowColor = '#f7991c'
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.beginPath()
  ctx.moveTo(x(at), y0)
  ctx.lineTo(x(at), y1)
  ctx.strokeStyle = '#fff7'
  ctx.lineWidth = 1
  ctx.stroke()
  dot(ctx, x(at), y(actual), 3.5, '#86d6f3')
  dot(ctx, x(at), y(curve[marked]), 3, gold)
  const f = w < 570 ? 10 : 12
  label(ctx, 'ψ₀(x) − x    ' + actual.toFixed(2), x0, y0 - 14, '#86d6f3', f, 'left')
  label(ctx, 'Σ ' + count + ' pairs    ' + curve[marked].toFixed(2), x1, y0 - 14, gold, f, 'right')
  if (w > 510) label(ctx, 'x = ' + at.toFixed(2), w / 2, y0 - 14, '#fff', 11)
}
