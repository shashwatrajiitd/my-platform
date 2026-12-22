const { sin, cos, sqrt } = Math

// Associated Legendre function P_l^m including the Condon–Shortley phase.
// The plot normalizes by its own maximum, so Y_l^m's positive scalar cancels.
export function legendre(l: number, m: number, x: number) {
  let p = 1
  for (let i = 1; i <= m; i++) p *= -(2 * i - 1) * sqrt(Math.max(0, 1 - x * x))
  if (l === m) return p
  let q = x * (2 * m + 1) * p
  for (let n = m + 2; n <= l; n++) {
    const r = ((2 * n - 1) * x * q - (n + m - 1) * p) / (n - m)
    p = q
    q = r
  }
  return q
}

export const major = 1.04,
  minor = 0.49
export function torus(u: number, v: number, lift = 0) {
  const r = minor + lift
  const a = major + r * cos(v)
  return [a * cos(u), a * sin(u), r * sin(v)]
}

export const curvature = (v: number) => cos(v) / (minor * (major + minor * cos(v)))

// Unit speed in the orthonormal frame along the two parameter curves.
// Parallel transport gives dθ/ds = -sin(v) du/ds. The conserved quantity
// (R + r cos v) cos θ provides a check on integration error.
export function geodesic(angle: number, length: number) {
  const path: number[][] = []
  const n = Math.ceil(length / 0.025),
    ds = length / n
  let u = 0,
    v = 0,
    theta = angle
  function velocity(v: number, theta: number) {
    const du = cos(theta) / (major + minor * cos(v))
    return [du, sin(theta) / minor, -sin(v) * du]
  }
  for (let i = 0; i <= n; i++) {
    path.push([u, v, theta])
    const a = velocity(v, theta)
    const b = velocity(v + (ds * a[1]) / 2, theta + (ds * a[2]) / 2)
    const c = velocity(v + (ds * b[1]) / 2, theta + (ds * b[2]) / 2)
    const d = velocity(v + ds * c[1], theta + ds * c[2])
    u += (ds * (a[0] + 2 * b[0] + 2 * c[0] + d[0])) / 6
    v += (ds * (a[1] + 2 * b[1] + 2 * c[1] + d[1])) / 6
    theta += (ds * (a[2] + 2 * b[2] + 2 * c[2] + d[2])) / 6
  }
  return path
}
