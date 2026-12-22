import { lorentz, percentage, twins, type View } from './relativityTheory'

const ice = '#7ad4ff',
  gold = '#ffad72',
  white = '#fffcf4',
  muted = '#a2bbcf'
function polygon(ctx: CanvasRenderingContext2D, points: number[], color: string | CanvasGradient) {
  ctx.beginPath()
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}
function line(ctx: CanvasRenderingContext2D, points: number[], color: string, width = 1) {
  ctx.beginPath()
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}
function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}
function label(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  px: number,
  color: string = white,
  align: CanvasTextAlign = 'center',
) {
  ctx.font = px + 'px Plex,monospace'
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(str, x, y)
}
function cockpit(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, clean: boolean) {
  ctx.save()
  const wide = w > 560
  const panelSize = Math.min(h * 0.205, 158),
    base = h - panelSize
  const half = w / 2
  for (const side of [-1, 1]) {
    ctx.save()
    ctx.translate(half, 0)
    ctx.scale(side, 1)
    const start = half * (wide ? 0.75 : 0.8)
    ctx.save()
    ctx.translate(start, -2)
    ctx.transform(1, 0, (half - start) / (h * 0.5), 1, 0, 0)
    const span = Math.min(half * 0.13, 83)
    const edge = ctx.createLinearGradient(-span * 0.57, 0, span * 0.5, 0)
    const finishes = ['#0b1016', '#4b535e', '#1e2733', '#080a10', '#05070d', '#171b25', '#47505f', '#151d28']
    finishes.forEach((col, i) => edge.addColorStop(i / 7, col))
    ctx.fillStyle = edge
    ctx.fillRect(-span * 0.58, 0, span, h)
    for (let j = 0; j < 10; j++) {
      ctx.fillStyle = '#060910'
      ctx.fillRect(-0.45 * span, 65 * j, span * 0.64, 4)
      dot(ctx, -span * 0.31, 65 * j + 22, 3, '#111720')
      dot(ctx, -span * 0.31, 65 * j + 21, 1.5, '#363c48')
    }
    ctx.fillStyle = side === 1 ? '#99e4ff71' : '#ffb081a1'
    ctx.fillRect(-span * 0.59, 0, 1, h * 0.38)
    ctx.restore()
    const g = ctx.createLinearGradient(half * 0.5, base, half, base + panelSize)
    g.addColorStop(0, '#222b35')
    g.addColorStop(0.38, '#0e111a')
    g.addColorStop(0.52, '#333b42')
    g.addColorStop(1, '#04060b')
    const roof = [
      half * 0.36,
      h + 2,
      half * 0.48,
      base + 7,
      half * 0.78,
      base - 10,
      half,
      h * 0.61,
      half,
      h + 2,
    ]
    polygon(ctx, roof, g)
    line(ctx, roof.slice(2, -2), '#92aac6', 1)
    if (wide)
      for (let k = 0; k < 6; k++) {
        const y = base + 8 + k * 9
        line(ctx, [half * 0.81, y, half * 0.97, y - 8], k % 2 ? '#252b36' : '#040608', 4)
      }
    ctx.restore()
  }
  const consoleWidth = wide ? Math.min(w * 0.64, 775) : w * 0.97
  const x = consoleWidth / 2
  ctx.translate(half, base)
  const metal = ctx.createLinearGradient(0, -15, 0, panelSize)
  metal.addColorStop(0, '#6c7a89')
  metal.addColorStop(0.082, '#1e2530')
  metal.addColorStop(0.17, '#0e1018')
  metal.addColorStop(1, '#030406')
  const profile = [
    -x * 1.25,
    panelSize,
    -x * 0.96,
    12,
    -x * 0.67,
    -2,
    -x * 0.3,
    -3,
    -x * 0.2,
    -14,
    x * 0.2,
    -14,
    x * 0.3,
    -3,
    x * 0.67,
    -2,
    x * 0.96,
    12,
    x * 1.25,
    panelSize,
  ]
  polygon(ctx, profile, metal)
  line(ctx, profile, '#617390')
  for (let j = -14; j <= 14; j++) {
    ctx.fillStyle = Math.abs(j) < 8 + Math.sin(t * 0.25) * 3 ? '#94e6ff' : '#1c4961'
    ctx.fillRect((j * x) / 76, -6, x * 0.009, 2)
  }
  for (const side of [-1, 1]) {
    const center = x * 0.53 * side
    ctx.fillStyle = '#02050a'
    ctx.strokeStyle = '#252c37'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(center - x * 0.325, panelSize * 0.15, x * 0.65, panelSize * 0.52, 7)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = side === 1 ? '#ffae6233' : '#66bfff27'
    for (let i = 0; i < 15; i++)
      ctx.fillRect(center - x * 0.27 + i * x * 0.036, panelSize * 0.6, x * 0.028, 1.5)
    if (clean) {
      const color = side < 0 ? ice : gold
      const trace = []
      for (let k = 0; k < 76; k++) {
        const s = k / 75
        const f = Math.sin(8 * s + t) * 0.16 + Math.sin(59 * s + side * t) * 0.4 + Math.sin(138 * s) * 0.2
        trace.push(center + (s - 0.5) * x * 0.54, panelSize * (0.39 + 0.18 * f))
      }
      line(ctx, trace, color, 1.4)
      for (let i = -15; i <= 15; i++) {
        const a = (i / 16) * Math.PI
        line(
          ctx,
          [
            Math.sin(a) * panelSize * 0.24,
            panelSize * (0.4 + Math.cos(a) * 0.24),
            Math.sin(a) * panelSize * 0.2,
            panelSize * (0.4 + Math.cos(a) * 0.2),
          ],
          ice,
          1,
        )
      }
    }
    for (let i = 0; i < 4; i++) {
      const glow = i === 0 && side === 1 ? gold : i === 2 ? ice : '#385267'
      if (side === 1 || clean) dot(ctx, center + x * 0.06 * (i - 1.5), panelSize * 0.77, 2.1, glow)
    }
  }
  ctx.restore()
}

function clocks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  inside: boolean,
  ship: number,
  earth: number,
  beta: number,
) {
  ctx.save()
  const wide = w > 560
  const size = Math.min(h * 0.205, 158),
    base = h - size
  const half = wide ? Math.min(w * 0.64, 775) / 2 : w * 0.485
  const gauge = Math.min(size * 0.23, half * 0.155)
  const y = base + size * 0.4
  if (!inside) {
    ctx.fillStyle = '#05080fbb'
    ctx.strokeStyle = '#43576c75'
    ctx.beginPath()
    ctx.roundRect(w * 0.5 - half * 0.92, base + size * 0.094, half * 1.84, size * 0.61, 14)
    ctx.fill()
    ctx.stroke()
  }
  ctx.translate(w * 0.5, y)
  for (const [x, title, value, color] of [
    [-half * 0.53, 'EARTH', earth, ice],
    [half * 0.53, 'SHIP', ship, gold],
  ] as const) {
    label(ctx, title + '   /   YR', x, -size * 0.088, wide ? 11 : 9, color)
    label(ctx, value.toFixed(value > 1000 ? 1 : 3), x, size * 0.071, Math.min(24, size * 0.154, half * 0.096))
  }
  for (let k = 0; k < 36; k++) {
    const angle = Math.PI * (0.75 + (k * 1.5) / 35)
    const a = gauge,
      b = k % 5 ? gauge - 3 : gauge - 7
    line(
      ctx,
      [Math.cos(angle) * a, Math.sin(angle) * a, Math.cos(angle) * b, Math.sin(angle) * b],
      k < beta * 36 ? ice : '#394c5d',
      1.6,
    )
  }
  label(ctx, percentage(beta), 0, 1, Math.min(wide ? 11 : 9, (gauge * 2.22) / percentage(beta).length))
  ctx.restore()
}

function diagram(ctx: CanvasRenderingContext2D, w: number, h: number, v: View) {
  ctx.save()
  ctx.fillStyle = '#04070ddf'
  ctx.fillRect(0, 0, w, h)
  const { beta, progress } = v
  const { gamma, earth, now, x, returning } = twins(beta, progress)
  const oy = h * 0.737,
    ox = w * 0.462
  const size = Math.min(h * 0.565, w * 0.7)
  const here = ox + (x / gamma) * size,
    y = oy - progress * size
  const top = oy - size
  ctx.beginPath()
  ctx.rect(0, top - 8, w, size + 16)
  ctx.clip()
  for (let k = -12; k <= 12; k++) {
    line(ctx, [ox + k * size * 0.125, top, ox + k * size * 0.125, oy], '#93b6dd1a')
    if (k >= 0 && k <= 8) line(ctx, [0, oy - (size * k) / 8, w, oy - (size * k) / 8], '#93b6dd1a')
  }
  if (v.cone) {
    for (const side of [-1, 1]) {
      polygon(ctx, [here, y, here - size, y + side * size, here + size, y + side * size], '#3795ff12')
      line(ctx, [here - size, y + side * size, here, y, here + size, y + side * size], '#77caff75')
    }
  }
  const mid = ox + size * beta * 0.5
  line(ctx, [ox, oy, ox, top], ice, 2.5)
  line(ctx, [ox, oy, mid, oy - size * 0.5, ox, top], gold, 2.5)
  ctx.setLineDash([5, 4])
  const intercept = oy - ((v.aboard ? now : earth) / gamma) * size
  const slope = v.aboard ? (returning ? beta : -beta) : 0
  line(ctx, [0, intercept - slope * ox, w, intercept + slope * (w - ox)], '#fffcdbbc', 1.25)
  ctx.setLineDash([])
  dot(ctx, ox, intercept, 5, ice)
  ctx.shadowColor = gold
  ctx.shadowBlur = 18
  dot(ctx, here, y, 7, gold)
  ctx.restore()
  const px = w > 600 ? 12 : 10
  label(ctx, 't', ox - 14, top + 9, 13, ice)
  label(ctx, 'x', Math.min(w * 0.93, ox + size * 0.6), oy + 3, 13, muted)
  label(ctx, 'DEPART', ox - 16, oy, px, muted, 'right')
  label(ctx, 'RETURN', ox, top - 14, px, muted)
  label(ctx, 'TURN', mid + 11, oy - size * 0.5, px, gold, 'left')
  const txt = v.aboard
    ? 'Ship frame  /  Earth now ' + now.toFixed(2) + ' yr'
    : 'Earth frame  /  ' + x.toFixed(2) + ' ly from home'
  label(ctx, txt, w * 0.5, oy + Math.min(24, h * 0.046), px, white)
}

export function drawTelemetry(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  v: View,
  time: number,
  ship: number,
  earth: number,
  clean: boolean,
) {
  const inside = v.scene === 'Flight' && v.aboard
  if (inside) cockpit(ctx, w, h, time, clean)
  if (v.scene === 'Twins') diagram(ctx, w, h, v)
  if (clean) return
  if (v.scene === 'Length') {
    const extent = Math.min(w, h) * 0.366,
      k = v.aboard ? 1 : 1 / lorentz(v.beta)
    const y = h * 0.737,
      x = w * 0.5
    for (const side of [-1, 1]) {
      line(ctx, [x + side * extent, y - 6, x + side * extent, y + 6], muted)
      line(ctx, [x + side * extent * k, y - 8, x + side * extent * k, y + 8], gold, 2)
    }
    line(ctx, [x - extent, y, x + extent, y], '#cce2ff78')
    line(ctx, [x - extent * k, y, x + extent * k, y], gold, 2)
    label(ctx, 'Measured  /  ' + (100 * k).toFixed(2) + ' m', x, y + 19, w > 600 ? 13 : 11)
  }
  clocks(ctx, w, h, inside, ship, earth, v.beta)
}
