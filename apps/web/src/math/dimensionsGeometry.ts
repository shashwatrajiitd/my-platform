import { Matrix4, Vector4 } from 'three'

export const tau = 2 * Math.PI
export const stages = ['Build', 'Tesseract', 'Hopf', 'Klein', 'Slice'] as const
export const planes = ['XY', 'XZ', 'XW', 'YZ', 'YW', 'ZW']
const axes = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
]
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const ease = (n: number) => 0.5 - 0.5 * Math.cos(clamp(n) * Math.PI)
export type GeometryState = {
  stage: (typeof stages)[number]
  dimension: number
  angles: number[]
  orthographic: boolean
  perspective: number
  opacity: number
  slices: number
  fibers: number
  twist: number
  spin: boolean
  yaw: number
  pitch: number
  zoom: number
}
export const starting: GeometryState = {
  stage: 'Hopf',
  dimension: 0,
  angles: [0, 0, 0, 0, 0, 0],
  orthographic: false,
  perspective: 0.6,
  opacity: 0.85,
  slices: 0.35,
  fibers: 240,
  twist: 0.92,
  spin: true,
  yaw: 0,
  pitch: 0,
  zoom: 1,
}

export function rotation4(angles: number[]) {
  const result = new Matrix4()
  axes.forEach(([a, b], i) => {
    const d = angles[i],
      r = new Matrix4()
    const flip = Math.sin(d),
      keep = Math.cos(d)
    r.elements[a * 4 + a] = keep
    r.elements[b * 4 + b] = keep
    r.elements[b * 4 + a] = -flip
    r.elements[a * 4 + b] = flip
    result.premultiply(r)
  })
  return result
}

export const cubeEdges = Array.from({ length: 16 }, (_, a) =>
  Array.from({ length: 4 }, (_, axis) => [a, a | (1 << axis), axis]),
)
  .flat()
  .filter(([a, b]) => a !== b)

// Grow one axis at a time. W is a genuine fourth coordinate in this matrix,
// not the homogeneous coordinate used by the later 3D camera transformation.
export function hypercube(v: GeometryState) {
  const amount = v.stage === 'Build' ? v.dimension : 4
  const side = Array.from({ length: 4 }, (_, i) => clamp(amount - i))
  const m = rotation4(v.angles)
  const points = Array.from({ length: 1 << Math.ceil(amount) }, (_, i) => {
    const [x, y, z, w] = side.map((s, k) => s * (i & (1 << k) ? 1 : -1))
    const q = new Vector4(x, y, z, w).applyMatrix4(m)
    const k =
      (1 - 0.43 * side[2] - 0.09 * side[3]) / (v.orthographic ? 1 : 1 - q.w * (0.15 + 0.16 * v.perspective))
    return [q.x * k, q.y * k, q.z * k, q.w]
  })
  return points
}

// S³ ⊂ C² with |a|²+|b|²=1. Fixing η and φ fixes the point on S².
// The common phase t runs around one complete Hopf fiber.
export function hopf(t: number, eta: number, phi: number) {
  const a = Math.cos(eta),
    b = Math.sin(eta),
    w = b * Math.sin(t + phi)
  const scale = 1 / (1 - w)
  return [a * Math.cos(t) * scale, a * Math.sin(t) * scale, b * Math.cos(t + phi) * scale]
}

// A figure-eight cross section turns by half a revolution around a loop.
// The Klein identification is K(0,v) = K(2π,-v).
export function klein(u: number, v: number) {
  const s = Math.sin(v),
    d = Math.sin(2 * v),
    a = Math.cos(u * 0.5),
    b = Math.sin(u * 0.5)
  const r = 2.1 + a * s - b * d
  return [0.53 * r * Math.cos(u), 0.53 * r * Math.sin(u), 0.53 * (b * s + a * d)]
}

export const sectionRadius = (w: number) => Math.sqrt(Math.max(0, 1 - w * w))

export function sceneAt(time: number) {
  const t = time % 54
  const frame = { ...starting, angles: starting.angles.slice() }
  let fade = 1
  for (const cut of [18, 34, 44, 54]) fade = Math.min(fade, ease(Math.abs(t - cut) / 0.6))
  if (time > 54 && t < 0.6) fade = ease(t / 0.6)
  if (t < 18) {
    frame.stage = t < 11 ? 'Build' : 'Tesseract'
    const dimension = clamp((t - 0.85) / 2.35, 0, 4)
    frame.dimension = Math.floor(dimension) + ease(dimension % 1)
    const rotating = ease((t - 8) / 6)
    frame.angles[2] = rotating * (t - 7) * 0.33
    frame.angles[4] = rotating * (t - 6) * 0.19
    frame.angles[5] = rotating * (t - 10) * 0.17
    frame.spin = false
  } else if (t < 34) {
    frame.stage = 'Hopf'
    frame.fibers = Math.round(18 + 260 * ease((t - 18) / 4))
    frame.twist = 0.48 + 0.44 * Math.sin(t * 0.54)
  } else if (t < 44) {
    frame.stage = 'Klein'
  } else {
    frame.stage = 'Slice'
    frame.slices = -Math.cos(((t - 44) / 10) * Math.PI)
  }
  return { frame, fade }
}

export function describe(v: GeometryState) {
  if (v.stage === 'Build') {
    const d = Math.ceil(v.dimension)
    return d + 'D  /  ' + ['Point', 'Line segment', 'Square', 'Cube', 'Tesseract'][d]
  }
  if (v.stage === 'Tesseract') return 'Tesseract  /  16 vertices  ·  32 edges'
  if (v.stage === 'Hopf') return 'Hopf fibration  /  ' + v.fibers + ' linked circles'
  if (v.stage === 'Klein') return 'Klein bottle  /  Figure-eight immersion'
  return 'S³  /  w = ' + v.slices.toFixed(2) + '  ·  radius ' + sectionRadius(v.slices).toFixed(2)
}
