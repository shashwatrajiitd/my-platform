// Boyer–Lindquist coordinates, lengths in GM/c² and |a| < 1.
export const horizon = (a: number) => 1 + Math.sqrt(1 - a * a)
export const photonRadius = (a: number, sign = 1) => 2 * (1 + Math.cos((2 / 3) * Math.acos(-sign * a)))

export function innerOrbit(a: number) {
  const z = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a))
  const w = Math.sqrt(3 * a * a + z * z)
  return 3 + w - Math.sign(a) * Math.sqrt((3 - z) * (3 + z + 2 * w))
}

// Proper time / far-field coordinate time for a zero-angular-momentum
// observer hovering at fixed r and latitude, outside the event horizon.
export function lapse(r: number, a: number, latitude: number) {
  const mu = Math.sin(latitude)
  const sigma = r * r + a * a * mu * mu
  const delta = r * r - 2 * r + a * a
  const area = (r * r + a * a) ** 2 - a * a * delta * (1 - mu * mu)
  return Math.sqrt((delta * sigma) / area)
}

export type Trace = { points: [number, number][]; outcome: string; closest: number }

export function tracePhoton(a: number, b: number): Trace {
  // Equatorial Kerr null geodesic from past null infinity. B is Lz/E.
  // Integrate in Mino time. u = 1/r has no turning-point singularity.
  const stop = horizon(a) + 0.006
  const points: [number, number][] = []
  let u = 0,
    velocity = 1,
    phi = -Math.PI,
    closest = Infinity,
    outcome = 'Orbiting'
  function acceleration(x: number) {
    return (a * a - b * b) * x + 3 * (b - a) ** 2 * x * x
  }
  function turn(x: number) {
    return b + (a * (2 * x - a * b * x * x)) / Math.max(0.00001, 1 - 2 * x + a * a * x * x)
  }
  for (let i = 0; i < 6000; i++) {
    if (u > 0) {
      const r = 1 / u
      if (r < 22) points.push([r * Math.cos(phi), r * Math.sin(phi)])
      closest = Math.min(r, closest)
      if (r <= stop) {
        outcome = 'Captured'
        break
      }
    } else if (i) {
      outcome = 'Escaped'
      break
    }
    const h = Math.min(0.009 / Math.max(1, Math.abs(b)), 0.08 / Math.max(1, Math.abs(turn(u))))
    const k1 = acceleration(u)
    const u2 = u + h * velocity * 0.5,
      v2 = velocity + h * k1 * 0.5
    const k2 = acceleration(u2)
    const u3 = u + h * v2 * 0.5,
      v3 = velocity + h * k2 * 0.5
    const k3 = acceleration(u3)
    const u4 = u + h * v3,
      v4 = velocity + h * k3
    phi += (h * (turn(u) + 2 * turn(u2) + 2 * turn(u3) + turn(u4))) / 6
    u += (h * (velocity + 2 * v2 + 2 * v3 + v4)) / 6
    velocity += (h * (k1 + 2 * k2 + 2 * k3 + acceleration(u4))) / 6
  }
  return { points, outcome, closest }
}
