export const speeds = [0.5, 0.9, 0.99, 0.999, 0.9999, 0.999999]
export const lorentz = (beta: number) => 1 / Math.sqrt((1 - beta) * (1 + beta))
export const doppler = (beta: number, cosine: number) => lorentz(beta) * (1 + beta * cosine)
export const aberrate = (beta: number, cosine: number) => (cosine + beta) / (1 + beta * cosine)
export const percentage = (beta: number) => Number((beta * 100).toFixed(4)) + '%'
export const labels = ['Flight', 'Length', 'Twins'] as const
export type Frame = (typeof labels)[number]
export type View = {
  scene: Frame
  beta: number
  aboard: boolean
  doppler: boolean
  beam: boolean
  optical: boolean
  cone: boolean
  progress: number
}
export const original: View = {
  scene: 'Flight',
  beta: 0.9,
  aboard: true,
  doppler: true,
  beam: true,
  optical: true,
  cone: true,
  progress: 0,
}

export function twins(beta: number, tau: number) {
  const gamma = lorentz(beta),
    earth = gamma * tau
  const returning = tau >= 0.5
  const x = Math.min(tau, 1 - tau) * beta * gamma
  // In the comoving inertial system, simultaneous events obey Δt = β Δx.
  const now = earth - (returning ? -beta : beta) * x
  return { gamma, earth, x, now, returning }
}

// The ship's rest coordinates are X,Y,Z. Intersect each vertex's worldline
// with the observer's past light cone. c = 1, observer at (0,0,d), reception
// at t = d. The rationalized root stays well conditioned for beta near 1.
export function apparentX(beta: number, d: number, x: number, y: number, z: number) {
  const a = x / lorentz(beta),
    b = d + beta * a
  const c = d * d - a * a - y * y - (d - z) ** 2
  const emitted = c / (b + Math.sqrt(Math.max(0, b * b - (1 - beta * beta) * c)))
  return a + beta * emitted
}
