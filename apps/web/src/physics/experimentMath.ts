export type Vec = [number, number]
const { sin, cos, sqrt, PI } = Math
export function correlations(theta: number) {
  const x = (theta * PI) / 90
  return [cos(x), cos(-x), sin(x), -sin(x)]
}
export const score = (e: number[]) => e[0] + e[1] + e[2] - e[3]
export function disorder(f: number) {
  const term = (p: number) => (p <= 0 ? 0 : -p * Math.log(p))
  return term(f) + term(1 - f)
}

export function system(heavy: number, encounter: boolean) {
  const q = encounter
    ? [-0.81, 0.26, 0.62, 0.51, 0.25, -0.65]
    : [0.97000436, -0.24308753, -0.97000436, 0.24308753, 0, 0]
  const v = encounter
    ? [0.05, -0.38, 0.3, 0.43, -0.35 / heavy, -0.05 / heavy]
    : [0.466203685, 0.43236573, 0.466203685, 0.43236573, -0.93240737 / heavy, -0.86473146 / heavy]
  const masses = [1, 1, heavy]
  const kick = (dt: number) => {
    for (let i = 0; i < 2; i++)
      for (let j = i + 1; j < 3; j++) {
        const dx = q[2 * j] - q[2 * i],
          dy = q[2 * j + 1] - q[2 * i + 1]
        const force = dt / (dx * dx + dy * dy + 1e-6) ** 1.5
        v[2 * i] += dx * force * masses[j]
        v[2 * i + 1] += dy * force * masses[j]
        v[2 * j] -= dx * force * masses[i]
        v[2 * j + 1] -= dy * force * masses[i]
      }
  }
  function advance(dt: number) {
    kick(dt * 0.5)
    for (let i = 0; i < 6; i++) q[i] += v[i] * dt
    kick(dt * 0.5)
  }
  return { q, v, advance }
}

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1]
export const unit = (x: number, y: number): Vec => {
  const len = Math.hypot(x, y)
  return [x / len, y / len]
}
// Vector Snell law, with specular reflection above the critical angle.
export function refract(incident: Vec, normal: Vec, ratio: number) {
  const d = dot(incident, normal),
    cosine = 1 - ratio * ratio * (1 - d * d)
  const reflected = cosine < 0
  const s = reflected ? 1 : ratio
  const h = reflected ? -2 * d : Math.sign(d) * sqrt(cosine) - s * d
  return { dir: [s * incident[0] + h * normal[0], s * incident[1] + h * normal[1]] as Vec, reflected }
}
export function trace(origin: Vec, direction: Vec, shape: Vec[], index: number) {
  let p = origin,
    u = direction,
    inside = false
  const path = [origin]
  for (let bounce = 0; bounce < 12; bounce++) {
    let dist = Infinity,
      edge: Vec = [0, 0]
    for (let i = 0; i < shape.length; i++) {
      const a = shape[i],
        b = shape[(i + 1) % shape.length]
      const x = b[0] - a[0],
        y = b[1] - a[1],
        den = u[0] * y - u[1] * x
      if (Math.abs(den) < 1e-9) continue
      const w = a[0] - p[0],
        h = a[1] - p[1]
      const l = (w * y - h * x) / den,
        k = (w * u[1] - h * u[0]) / den
      if (l > 1e-5 && k >= 0 && k <= 1 && l < dist) {
        dist = l
        edge = unit(-y, x)
      }
    }
    if (!Number.isFinite(dist)) {
      path.push([p[0] + u[0] * 2400, p[1] + u[1] * 2400])
      break
    }
    p = [p[0] + dist * u[0], p[1] + dist * u[1]]
    path.push(p)
    const hit = refract(u, edge, inside ? index : 1 / index)
    u = hit.dir
    if (!hit.reflected) inside = !inside
  }
  return path
}
export function vibration(x: number, y: number, m: number, disc: boolean, choice: number) {
  const a = x * PI,
    b = y * PI
  if (disc) {
    const r = Math.hypot(x - 0.5, y - 0.5) * 2
    return sin(r * 3 * PI) * cos(m * Math.atan2(y - 0.5, x - 0.5))
  }
  return (cos(a * m) * cos(b) + (choice ? 1 : -1) * cos(b * m) * cos(a)) * 0.5
}
