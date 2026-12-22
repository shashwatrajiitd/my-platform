export type Point = [number, number]
export type Term = { n: number; x: number; y: number; radius: number; phase: number }
const tau = 2 * Math.PI
// Radix-2 decimation in time. Negative frequencies rotate clockwise.
export function spectrum(points: Point[]): Term[] {
  const N = points.length
  if (N < 2 || N & (N - 1)) throw Error('Use a power of two samples')
  const a = points.map(([x, y]) => [x, y])
  for (let i = 1, j = 0; i < N; i++) {
    let bit = N >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) [a[i], a[j]] = [a[j], a[i]]
  }
  for (let m = 2; m <= N; m *= 2)
    for (let i = 0; i < N; i += m)
      for (let k = 0; k < m / 2; k++) {
        const t = (-tau * k) / m,
          u = a[i + k],
          v = a[i + k + m / 2]
        const x = v[0] * Math.cos(t) - v[1] * Math.sin(t),
          y = v[0] * Math.sin(t) + v[1] * Math.cos(t)
        v[0] = u[0] - x
        v[1] = u[1] - y
        u[0] += x
        u[1] += y
      }
  return a
    .map(([u, v], k) => ({
      n: k > N / 2 ? k - N : k,
      x: u / N,
      y: v / N,
      radius: Math.hypot(u, v) / N,
      phase: Math.atan2(v, u),
    }))
    .sort((a, b) => b.radius - a.radius)
}
export function resample(points: Point[], count = 512): Point[] {
  const path = [...points, points[0]]
  const distances = [0]
  for (let j = 1; j < path.length; j++)
    distances[j] = distances[j - 1] + Math.hypot(path[j][0] - path[j - 1][0], path[j][1] - path[j - 1][1])
  const total = distances[distances.length - 1]
  let edge = 1
  return Array.from({ length: count }, (_, i) => {
    const d = (i * total) / count
    while (edge < path.length - 1 && distances[edge] < d) edge++
    const mix = (d - distances[edge - 1]) / (distances[edge] - distances[edge - 1] || 1)
    const a = path[edge - 1],
      b = path[edge]
    return [a[0] + (b[0] - a[0]) * mix, a[1] + (b[1] - a[1]) * mix]
  })
}
export function endpoint(terms: Term[], phase: number): Point {
  let x = 0,
    y = 0
  for (const term of terms) {
    const angle = term.phase + phase * tau * term.n
    x += term.radius * Math.cos(angle)
    y += term.radius * Math.sin(angle)
  }
  return [x, y]
}
