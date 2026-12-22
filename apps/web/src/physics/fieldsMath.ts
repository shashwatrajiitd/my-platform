export type Charge = { x: number; y: number; z: number; q: number }
export function electricAt(a: Charge, b: Charge, x: number, y: number, z: number, out: Float64Array) {
  const ux = x - a.x,
    uy = y - a.y,
    uz = z - a.z
  const vx = x - b.x,
    vy = y - b.y,
    vz = z - b.z
  const da = ux * ux + uy * uy + uz * uz + 0.00004
  const db = vx * vx + vy * vy + vz * vz + 0.00004
  const fa = a.q / (da * Math.sqrt(da)),
    fb = b.q / (db * Math.sqrt(db))
  out[0] = fa * ux + fb * vx
  out[1] = fa * uy + fb * vy
  out[2] = fa * uz + fb * vz
  return Math.min(da, db)
}

// Normalized midpoint stepping parameterizes a field line by arc length.
// Both source shells use equal-area points on a Fibonacci sphere.
export function electricLines(a: Charge, b: Charge, data: Float32Array, count: number, points: number) {
  const stepper = new Float64Array(3)
  const golden = Math.PI * (3 - Math.sqrt(5))
  const split = Math.round((count * Math.abs(a.q)) / (Math.abs(a.q) + Math.abs(b.q)))
  let i = 0
  for (let j = 0; j < count; j++) {
    const from = j < split ? a : b
    const n = j < split ? split : count - split,
      k = j < split ? j : j - split
    const u = ((k + 0.5) * 2) / n - 1,
      r = Math.sqrt(1 - u * u)
    let x = from.x + 0.132 * r * Math.cos(golden * k),
      y = from.y + 0.132 * u,
      z = from.z + 0.132 * r * Math.sin(golden * k)
    for (let p = 0; p < points; p++) {
      data[i++] = x
      data[i++] = y
      data[i++] = z
      const d2 = electricAt(a, b, x, y, z, stepper)
      if (d2 < 0.011 || d2 > 39) {
        while (++p < points) {
          data[i++] = x
          data[i++] = y
          data[i++] = z
        }
        break
      }
      const ds = Math.sign(from.q) * Math.min(0.112, 0.018 + 0.115 * Math.sqrt(d2))
      const t = (0.5 * ds) / Math.sqrt(stepper[0] ** 2 + stepper[1] ** 2 + stepper[2] ** 2 + 1e-15)
      electricAt(a, b, x + t * stepper[0], y + t * stepper[1], z + t * stepper[2], stepper)
      const k = ds / Math.sqrt(stepper[0] ** 2 + stepper[1] ** 2 + stepper[2] ** 2 + 1e-15)
      x += stepper[0] * k
      y += stepper[1] * k
      z += stepper[2] * k
    }
  }
  return split
}
export function dipole(angle: number, r: number, phi: number) {
  const length = r * Math.sin(angle) ** 2
  return [
    length * Math.sin(angle) * Math.cos(phi),
    length * Math.cos(angle),
    length * Math.sin(angle) * Math.sin(phi),
  ]
}
