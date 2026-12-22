import { horizon, photonRadius, type Trace } from './singularityMath'
import { clamp } from './stellarFrame'

const tau = 2 * Math.PI
const white = '#ffe9db',
  gold = '#ff9a4b'
export function photonLab(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spin: number,
  b: number,
  trace: Trace,
  progress: number,
) {
  const unit = Math.min(w, h) * 0.046,
    x = w * 0.5,
    y = h * 0.52
  const edge = horizon(spin)
  ctx.save()
  ctx.fillStyle = '#05060b'
  ctx.fillRect(0, 0, w, h)
  ctx.translate(x, y)
  ctx.strokeStyle = '#b0daff1d'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = -32; i <= 32; i += 2) {
    ctx.moveTo(unit * i, -y)
    ctx.lineTo(unit * i, y)
    ctx.moveTo(-x, unit * i)
    ctx.lineTo(x, unit * i)
  }
  ctx.stroke()
  const n = unit * edge
  const glow = ctx.createRadialGradient(0, 0, n, 0, 0, n * 3)
  glow.addColorStop(0, '#ff962e81')
  glow.addColorStop(0.15, '#ff942637')
  glow.addColorStop(1, '#e2620c00')
  ctx.fillStyle = glow
  ctx.fillRect(-n * 3, -n * 3, n * 6, n * 6)
  ctx.beginPath()
  ctx.arc(0, 0, n, 0, tau)
  ctx.fillStyle = '#000'
  ctx.fill()
  ctx.strokeStyle = gold
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.setLineDash([3, 4])
  ctx.strokeStyle = '#c9d8ff90'
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.arc(0, 0, unit * photonRadius(spin, s), 0, tau)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(-x, unit * b)
  ctx.lineTo(-2 * unit, unit * b)
  ctx.stroke()
  ctx.setLineDash([])
  const { points } = trace
  const at = Math.floor(clamp(progress) * (points.length - 1))
  ctx.beginPath()
  for (let i = 0; i <= at; i++) ctx.lineTo(points[i][0] * unit, -points[i][1] * unit)
  ctx.strokeStyle = '#90eaff'
  ctx.lineWidth = 2
  ctx.shadowColor = '#1dbfee'
  ctx.shadowBlur = 8
  ctx.stroke()
  const p = points[at]
  ctx.beginPath()
  ctx.arc(p[0] * unit, -p[1] * unit, 4, 0, tau)
  ctx.fillStyle = 'white'
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.font = '12px Plex,monospace'
  ctx.fillStyle = white
  ctx.textAlign = 'center'
  ctx.fillText('b = ' + b.toFixed(3) + ' Rg', -x * 0.67, unit * b - 12)
  ctx.fillStyle = gold
  ctx.fillText('HORIZON', 0, 4)
  ctx.restore()
}

export function clocks(ctx: CanvasRenderingContext2D, w: number, h: number, rate: number, t: number) {
  ctx.save()
  const radius = Math.min(42, w * 0.08, h * 0.077)
  const bottom = h - radius - 63
  const centerX = w * 0.5
  const boxWidth = Math.min(w - 22, 4 * radius + 165)
  ctx.fillStyle = 'rgba(5,5,8,.79)'
  ctx.strokeStyle = '#ffdeae3b'
  ctx.beginPath()
  ctx.roundRect(centerX - boxWidth / 2, bottom - radius - 16, boxWidth, radius * 2 + 46, 17)
  ctx.fill()
  ctx.stroke()
  for (const [title, side, factor] of [
    ['OBSERVER', -1, rate],
    ['FAR AWAY', 1, 1],
  ] as const) {
    const x = centerX + side * boxWidth * 0.246
    const color = side < 0 ? gold : white
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let j = 0; j < 60; j++) {
      const angle = (j / 60) * tau
      const r = radius - (j % 5 ? 2 : 5)
      ctx.moveTo(x + radius * Math.sin(angle), bottom - radius * Math.cos(angle))
      ctx.lineTo(x + r * Math.sin(angle), bottom - r * Math.cos(angle))
    }
    ctx.stroke()
    const seconds = factor * t
    const angle = (seconds * tau) / 60
    ctx.beginPath()
    ctx.moveTo(x, bottom)
    ctx.lineTo(x + (radius - 3) * Math.sin(angle), bottom - (radius - 3) * Math.cos(angle))
    ctx.lineWidth = 1.8
    ctx.stroke()
    ctx.font = '11px Plex,monospace'
    ctx.textAlign = 'center'
    ctx.fillText(title + '  ' + seconds.toFixed(1) + 's', x, bottom + radius + 18)
  }
  ctx.restore()
}
