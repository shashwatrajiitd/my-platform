import { clamp, smooth, zeta, zeros, diagonal, sieve } from './zetaMath'

type Ctx = CanvasRenderingContext2D
const gold = '#ffd581',
  teal = '#65e6db',
  white = '#f4efe9'
const tau = 2 * Math.PI
type ColorText = [string, string]
const face = (size: number) => size + 'px KaTeX_Main, Georgia, serif'

function line(c: Ctx, x: number, y: number, dx: number, dy: number, color: string, width = 1) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x + dx, y + dy)
  c.stroke()
}
function word(c: Ctx, text: string, x: number, y: number, color: string, size: number) {
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = face(size)
  c.fillText(text, x, y)
}
function circle(c: Ctx, x: number, y: number, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = color
  c.fill()
}
function tokenLine(c: Ctx, tokens: ColorText[], x: number, y: number, size: number, limit: number) {
  c.font = face(size)
  const total = tokens.reduce((sum, [text]) => sum + c.measureText(text).width, 0)
  c.save()
  c.translate(x, y)
  c.scale(Math.min(1, limit / total), 1)
  c.textAlign = 'left'
  c.textBaseline = 'middle'
  let left = -total / 2
  for (const [text, color] of tokens) {
    c.fillStyle = color
    c.fillText(text, left, 0)
    left += c.measureText(text).width
  }
  c.restore()
}

export function annotate(
  c: Ctx,
  w: number,
  h: number,
  stage: number,
  progress: number,
  pass: number,
  zero: number,
) {
  if (h < 305) return
  let fragments: ColorText[] = [],
    body = ''
  if (stage === 0) {
    const k = Math.floor(pass)
    if (k <= 1) {
      fragments = [['2,  3,  5,  7,  11,  …', gold]]
      body = 'Every whole number above one is built from primes.'
    } else if (k < sieve.length) {
      const p = sieve[k - 1]
      fragments = [
        [p + ' × ' + p, teal],
        ['  =  ', white],
        [String(p * p), gold],
      ]
      body = 'Sieve out multiples of ' + p + ' from its square onward.'
    } else {
      fragments = [
        ['Every survivor ', white],
        ['is prime.', gold],
      ]
      body = 'Rearrange them in a spiral. Do patterns appear?'
    }
  } else if (stage === 1) {
    if (progress < 0.58) {
      fragments = [
        [diagonal.primes + ' primes', gold],
        [' on one diagonal of ', white],
        [diagonal.cells + ' cells', teal],
      ]
      body = 'A pattern in the gaps hints at deeper structure.'
    } else {
      fragments = [
        ['ζ(2)', white],
        ['  =  ', white],
        ['1 + ¼ + ⅑ + …', teal],
        ['  =  ', white],
        ['⁴⁄₃ × ⁹⁄₈ × ²⁵⁄₂₄ × …', gold],
      ]
      body = 'Unique factorization turns a sum into a product over primes.'
    }
  } else if (stage === 3) {
    fragments = [
      ['Height from |ζ(s)|', teal],
      ['    ·    ', white],
      ['Hue from arg ζ(s)', gold],
    ]
    body = 'Follow the valleys down to zero.'
  } else if (stage === 4) {
    fragments = [
      ['ζ(', white],
      ['½ + ' + zeros[zero].toString().slice(0, 9) + '… i', teal],
      [')  =  ', white],
      ['0', gold],
    ]
    body = 'The hypothesis places every nontrivial zero on this line.'
  } else return
  const at = h - Math.min(164, Math.max(123, h * 0.18))
  const size = clamp(w * 0.032, 18, 30)
  const fade = c.createLinearGradient(0, at - 62, 0, at + 60)
  fade.addColorStop(0, '#04060900')
  fade.addColorStop(0.35, '#040609ea')
  fade.addColorStop(0.75, '#040609e6')
  fade.addColorStop(1, '#04060900')
  c.fillStyle = fade
  c.fillRect(0, at - 62, w, 122)
  tokenLine(c, fragments, w / 2, at - 6, size, w * 0.93)
  c.font = clamp(w * 0.016, 11, 15) + 'px Inter,sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#c3ced4'
  c.fillText(body, w / 2, at + size * 0.67, w * 0.94)
}

const halfSpan = 2
const gamma = zeros[0]
const toT = (value: number) => gamma + halfSpan * (2 * value - 1)
const pair = (s: number, t: number) => {
  const { real, imag } = zeta(s, t)
  return { x: s - 0.5, y: t - gamma, real, imag }
}
const path = Array.from({ length: 321 }, (_, i) => pair(0.5, toT(i / 320)))
const mesh = Array.from({ length: 18 }, (_, k) => {
  const fixed = ((k % 9) - 4) * 0.25
  return Array.from({ length: 111 }, (_, j) => {
    const v = j / 55 - 1
    return k < 9 ? pair(0.5 + fixed, gamma + 2 * v) : pair(0.5 + v, gamma + 2 * fixed)
  })
})
export function cursorT(p: number) {
  return toT(p).toFixed(6)
}

// The input and output use the same local scale. The interpolation animates
// the coordinate grid only. The moving tip is always the evaluated ζ value.
export function mapping(c: Ctx, w: number, h: number, fraction: number, bend: number) {
  const size = Math.min((w - 38) * 0.44, (h - 162) * 0.79)
  if (size < 60) return
  const centers = [w * 0.257, w * 0.743],
    yc = h * 0.495,
    unit = size / 4.7
  const at = pair(0.5, toT(fraction))
  const font = clamp(size * 0.061, 13, 25)
  const top = yc - size * 0.5
  const bottom = yc + size * 0.5
  c.save()
  c.fillStyle = '#05080e'
  c.fillRect(0, 0, w, h)
  for (let side = 0; side < 2; side++) {
    const x = centers[side],
      color = side ? gold : teal
    const realAxis = x - (side ? 0 : 0.5 * unit)
    const yAxis = yc + (side ? 0 : (gamma - 14) * unit)
    const left = x - size / 2
    const under = c.createRadialGradient(x, yc, 0, x, yc, size * 0.63)
    under.addColorStop(0, side ? '#22180e' : '#09222a')
    under.addColorStop(1, '#05080e00')
    c.fillStyle = under
    c.fillRect(left, top, size, size)
    c.save()
    c.beginPath()
    c.rect(left, top, size, size)
    c.clip()
    for (let k = -6; k <= 6; k++) {
      line(c, realAxis + k * unit * 0.5, top, 0, size, '#b9cbe728', 0.8)
      line(c, left, yAxis + k * unit * 0.5, size, 0, '#b9cbe728', 0.8)
    }
    line(c, realAxis, top, 0, size, '#ccd7f099')
    line(c, left, yAxis, size, 0, '#ccd7f099')
    const u = side ? bend : 0
    for (const row of mesh) {
      c.beginPath()
      for (const p of row)
        c.lineTo(x + unit * (p.x * (1 - u) + p.real * u), yc - unit * (p.y * (1 - u) + p.imag * u))
      c.lineWidth = 1
      c.strokeStyle = side ? '#5ad6d849' : '#5ad6d81d'
      c.stroke()
    }
    const tipX = x + unit * (side ? at.real : 0),
      tipY = yc - unit * (side ? at.imag : at.y)
    c.beginPath()
    for (let i = 0; i < path.length; i++) {
      const p = path[i]
      c.lineTo(x + (side ? p.real * unit : 0), yc - unit * (side ? p.imag : p.y))
    }
    c.strokeStyle = color + '58'
    c.lineWidth = 1.6
    c.stroke()
    c.beginPath()
    for (let i = 0; i <= fraction * 320; i++) {
      const p = path[i]
      c.lineTo(x + (side ? p.real * unit : 0), yc - unit * (side ? p.imag : p.y))
    }
    c.lineTo(tipX, tipY)
    c.strokeStyle = color
    c.lineWidth = 2.5
    c.stroke()
    c.shadowColor = color
    c.shadowBlur = 14
    circle(c, tipX, tipY, 5, color)
    circle(c, tipX, tipY, 2, '#fff')
    c.shadowBlur = 0
    c.beginPath()
    c.arc(x, yc, 7 + 6 * Math.exp(-Math.abs(fraction - 0.5) * 10), 0, tau)
    c.strokeStyle = color
    c.lineWidth = 1.25
    c.stroke()
    word(c, side ? '0' : '½', x + 13, yc + 15, white, 13)
    if (!side) word(c, '14i', realAxis - 15, yAxis - 10, '#c6c9d3', 12)
    else word(c, 'i', realAxis - 10, yc - unit, '#c6c9d3', 13)
    c.restore()
    word(c, side ? 'ζ(s)' : 's = ½ + it', x, top - font * 0.92, color, font)
    const component = Math.abs(at.imag).toFixed(3)
    const value = side
      ? Math.abs(at.real) + Math.abs(at.imag) < 1e-8
        ? '≈ 0'
        : at.real.toFixed(3) + (at.imag < 0 ? ' − ' : ' + ') + component + 'i'
      : 't = ' + toT(fraction).toFixed(5)
    word(c, value, x, bottom + font * 0.9, color, Math.max(12, font * 0.74))
  }
  const aw = Math.min(44, w * 0.041)
  line(c, w / 2 - aw / 2, yc, aw, 0, white, 1.5)
  line(c, w / 2 + aw / 2, yc, -aw * 0.25, -aw * 0.17, white, 1.5)
  line(c, w / 2 + aw / 2, yc, -aw * 0.25, aw * 0.17, white, 1.5)
  if (h - bottom > 142) {
    const close = Math.abs(fraction - 0.5) < 0.000001
    tokenLine(
      c,
      close
        ? [
            ['At t ≈ 14.134725', teal],
            [', the image reaches ', white],
            ['zero.', gold],
          ]
        : [
            ['Trace the critical line.', teal],
            ['  Watch its image bend.', gold],
          ],
      w / 2,
      bottom + font * 2.52,
      clamp(w * 0.023, 14, 21),
      w * 0.9,
    )
  }
  c.restore()
}
export function guidedProgress(p: number) {
  if (p < 0.42) return 0.5 * smooth(p / 0.42)
  if (p < 0.56) return 0.5
  return 0.5 + 0.5 * smooth((p - 0.56) / 0.44)
}
