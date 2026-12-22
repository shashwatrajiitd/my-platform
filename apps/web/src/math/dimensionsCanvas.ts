import {
  cubeEdges,
  ease,
  hopf,
  hypercube,
  klein,
  sectionRadius,
  tau,
  type GeometryState,
} from './dimensionsGeometry'

// Same construction and projections as the GPU version, drawn as sampled
// curves for a browser that cannot obtain a WebGL 2 context.
export function drawDimensionsCanvas(ctx: CanvasRenderingContext2D, v: GeometryState, time: number) {
  const c = ctx.canvas,
    w = c.clientWidth,
    h = c.clientHeight,
    dpi = Math.min(devicePixelRatio, 1.5)
  if (c.width !== Math.round(w * dpi) || c.height !== Math.round(h * dpi)) {
    c.width = Math.round(w * dpi)
    c.height = Math.round(h * dpi)
  }
  ctx.setTransform(dpi, 0, 0, dpi, (w * dpi) / 2, (h * dpi) / 2)
  ctx.clearRect(-w / 2, -h / 2, w, h)
  const t = time
  const size = Math.min(w, h) * 0.213 * v.zoom
  const cube = v.stage === 'Build' || v.stage === 'Tesseract'
  const lift = v.stage === 'Build' ? ease(v.dimension - 2) : 1
  const xAngle = v.pitch + (cube ? -0.43 * lift : 0.83),
    yAngle = v.yaw + (cube ? 0.51 * lift : t * 0.11)
  const [cx, sx, cy, sy] = [Math.cos(xAngle), Math.sin(xAngle), Math.cos(yAngle), Math.sin(yAngle)]
  function point([x, y, z]: number[]) {
    const by = y * cx - z * sx,
      bz = y * sx + z * cx
    const f = size / (1 - (bz * cy - x * sy) * 0.12 * v.perspective)
    return [(x * cy + bz * sy) * f, -by * f]
  }
  const color = (hue: number) => 'hsl(' + hue + ',95%,73%)'
  function path(fn: (p: number) => number[], hue: number, width = 1) {
    ctx.beginPath()
    for (let i = 0; i <= 84; i++) {
      const [x, y] = point(fn((tau * i) / 84))
      ctx.lineTo(x, y)
    }
    ctx.strokeStyle = color(hue)
    ctx.lineWidth = width
    ctx.stroke()
  }
  ctx.globalAlpha = 0.24 + 0.76 * v.opacity
  if (cube) {
    const pts = hypercube(v).map(point)
    for (const [a, b, axis] of cubeEdges)
      if (b < pts.length) {
        ctx.beginPath()
        ctx.moveTo(pts[a][0], pts[a][1])
        ctx.lineTo(pts[b][0], pts[b][1])
        ctx.lineWidth = 2
        ctx.strokeStyle = color(174 + 55 * axis)
        ctx.stroke()
      }
    for (const [x, y] of pts) {
      ctx.beginPath()
      ctx.shadowColor = '#8ddfff'
      ctx.shadowBlur = 20
      ctx.arc(x, y, pts.length === 1 ? 13 : 4, 0, tau)
      ctx.fillStyle = '#fff'
      ctx.fill()
    }
    ctx.shadowBlur = 0
  } else if (v.stage === 'Hopf') {
    ctx.globalAlpha *= 0.67
    for (let i = 0; i < v.fibers; i++) {
      const l = (Math.floor(i / 9) * 0.618034) % 1,
        phi = ((i % 9) * tau) / 9 + t * 0.057 + l * (1.85 * v.twist + 0.22)
      path((a) => hopf(a, 0.11 + 0.87 * l, phi).map((n) => n * 0.68), 40 * i + 60 * l + t * 6)
    }
  } else if (v.stage === 'Klein') {
    ctx.globalAlpha *= 0.48
    for (let i = 0; i < 108; i++) path((a) => klein((i * tau) / 108, a), 150 + i * 1.75 + t * 6, 1.25)
  } else {
    const r = 1.42 * sectionRadius(v.slices)
    for (let i = 0; i < 36; i++) {
      const phi = (i * tau) / 36
      path(
        (a) => [r * Math.cos(a) * Math.cos(phi), r * Math.sin(a), r * Math.cos(a) * Math.sin(phi)],
        180 + i * 3,
      )
    }
    path((a) => [1.42 * Math.cos(a), 1.42 * Math.sin(a), 0], 40)
  }
  ctx.globalAlpha = 1
}
