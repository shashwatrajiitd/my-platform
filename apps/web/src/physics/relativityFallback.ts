import { aberrate, apparentX, doppler, lorentz, type View } from './relativityTheory'
import { overlay, clamp } from './stellarFrame'

// A point catalogue and wireframe retain the frame changes, emission times
// and ruler comparison when WebGL 2 cannot be initialized.
export function simplifiedFlight(canvas: HTMLCanvasElement, v: View, t: number, bank: number) {
  const { ctx, w, h } = overlay(canvas)
  ctx.fillStyle = '#050915'
  ctx.fillRect(0, 0, w, h)
  const aboard = v.aboard && v.scene === 'Flight',
    beta = aboard ? v.beta : 0
  ctx.save()
  ctx.translate(w / 2, h / 2)
  for (let i = 0; i < 2800; i++) {
    const cosine = (2 * (i + 0.5)) / 2800 - 1
    const mu = aberrate(beta, cosine)
    if (mu <= 0) continue
    const r = (0.5 * h * Math.sqrt(1 - mu * mu)) / mu
    const phi = i * 2.399963 + 0.02 * t
    const x = r * Math.cos(phi),
      y = r * Math.sin(phi)
    if (Math.abs(x) > w * 0.5 || Math.abs(y) > h * 0.5) continue
    const shift = doppler(beta, cosine),
      size = i % 9 ? 1 : 1.9
    ctx.fillStyle = v.doppler && shift > 1.15 ? '#69c9ff' : v.doppler && shift < 0.85 ? '#ff996d' : '#e4edff'
    ctx.globalAlpha = clamp((0.55 + 0.28 * Math.cos(i)) * (v.beam ? shift ** 4 : 1), 0.031, 1)
    ctx.fillRect(x, y, size, size)
  }
  if (v.scene === 'Length' || (v.scene === 'Flight' && !aboard)) {
    const b = v.aboard ? 0 : v.beta,
      d = 8.25 / Math.min(1, w / h),
      f = h / (2 * Math.tan(0.1 * Math.PI))
    const profile = [
      [-1.95, 0.73],
      [-1.5, 0.65],
      [-1.25, 0.41],
      [0.2, 0.62],
      [1.2, 0.52],
      [1.95, 0.09],
    ]
    ctx.globalAlpha = 0.85
    for (let i = 0; i < 36; i++) {
      ctx.beginPath()
      const theta = (i / 36) * 2 * Math.PI + bank
      for (const [x, r] of profile) {
        const y = r * Math.sin(theta),
          z = r * Math.cos(theta)
        const a = v.optical || v.scene === 'Flight' ? apparentX(b, d, x, y, z) : x / lorentz(b)
        ctx.lineTo((a * f) / (d - z), (y * f) / (d - z))
      }
      ctx.strokeStyle = i % 3 === 0 ? '#ffc092' : '#9bdfff'
      ctx.stroke()
    }
  }
  ctx.restore()
}
