export const epochs = [
  ['Early universe', 'Primordial fluctuations'],
  ['Primordial plasma', 'A hot, opaque sea'],
  ['First light escapes', 'Cosmic microwave background'],
  ['Dark ages', 'Matter gathers in dark halos'],
  ['First stars', 'Hydrogen begins to glow'],
  ['Galaxy formation', 'Gas settles into disks'],
  ['Cosmic web', 'Matter traces out filaments'],
  ['Present universe', 'A sky filled with galaxies'],
  ['Possible future', 'Distant galaxies fade'],
] as const
export const scales = [
  'Earth',
  'Solar System',
  'Milky Way',
  'Local Group',
  'Laniakea',
  'Cosmic web',
  'Observable universe',
]
export const cosmologies: [string, number, number][] = [
  ['Planck reference', 67.4, 0.315],
  ['Matter only', 67.4, 1],
  ['More dark energy', 67.4, 0.15],
]
// Closed-form spatially flat matter + cosmological constant model. Radiation
// ceases to be negligible at early times, so the first scenes are illustrative.
export function cosmology(hubble: number, matter: number) {
  const lambda = 1 - matter
  const h = hubble / 977.79222 // km/s/Mpc to inverse Gyr
  const age =
    lambda === 0 ? 2 / (3 * h) : (Math.asinh(Math.sqrt(lambda / matter)) * 2) / (3 * h * Math.sqrt(lambda))
  function scale(t: number) {
    return lambda === 0
      ? (1.5 * h * t) ** (2 / 3)
      : (matter / lambda) ** (1 / 3) * Math.sinh(1.5 * h * Math.sqrt(lambda) * t) ** (2 / 3)
  }
  function time(p: number) {
    const list = [1e-11, 0.00003, 0.00038, 0.045, 0.185, 0.92, age * 0.42, age, age + 38]
    const i = Math.min(7, Math.floor(p)),
      x = p - i
    return list[i] * (list[i + 1] / list[i]) ** x
  }
  return { age, scale, time, lambda, hubble, matter }
}
// Convert the time in gigayears before rounding so intermediate slider
// positions in the first millennium keep a nonzero age.
export function timeLabel(gyr: number) {
  const years = gyr * 1e9
  if (years < 1) return Math.round(years * 365.25) + ' days'
  if (years < 1e6) {
    const n = Math.round(years)
    return n.toLocaleString('en-US') + (n === 1 ? ' year' : ' years')
  }
  if (gyr < 1) return Math.round(gyr * 1000) + ' million years'
  return gyr.toFixed(1) + ' billion years'
}
export type Expansion = ReturnType<typeof cosmology>

export function rng(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export const bodyCount = 512
export function bodies() {
  const next = rng(1992),
    a = new Float32Array(bodyCount * 8)
  for (let j = 0; j < bodyCount; j++) {
    const i = j * 8,
      left = j < bodyCount / 2,
      side = left ? -1 : 1
    const r = 0.035 + next() ** 0.72 * 0.41
    const angle = next() * 2 * Math.PI,
      s = Math.sin(angle),
      c = Math.cos(angle)
    const v = Math.sqrt(((r / 0.45) ** 1.4 * 0.46) / r)
    const pitch = left ? 0.08 : 0.62
    a.set(
      [
        side * 0.77 + r * c,
        side * 0.23 + r * s * Math.cos(pitch),
        (next() - 0.5) * 0.042 + r * s * Math.sin(pitch),
        1 / bodyCount,
        -v * s - side * 0.16,
        v * c * Math.cos(pitch) + side * 0.23,
        v * c * Math.sin(pitch),
        0,
      ],
      i,
    )
  }
  return a
}
export const softening = 0.035
// Symplectic Euler in dimensionless units with Plummer softening. CPU and
// GPU consume the same interleaved positions, masses and velocities.
export function gravityStep(a: Float32Array, b: Float32Array, dt: number, g: number) {
  for (let i = 0; i < a.length; i += 8) {
    const x = a[i],
      y = a[i + 1],
      z = a[i + 2]
    let ax = 0,
      ay = 0,
      az = 0
    for (let j = 0; j < a.length; j += 8) {
      const dx = a[j] - x,
        dy = a[j + 1] - y,
        dz = a[j + 2] - z
      const d = dx * dx + dy * dy + dz * dz + softening * softening
      const a0 = a[j + 3] / (d * Math.sqrt(d))
      ax += dx * a0
      ay += dy * a0
      az += dz * a0
    }
    b[i + 4] = a[i + 4] + ax * g * dt
    b[i + 5] = a[i + 5] + ay * g * dt
    b[i + 6] = a[i + 6] + az * g * dt
    b[i] = x + b[i + 4] * dt
    b[i + 1] = y + b[i + 5] * dt
    b[i + 2] = z + b[i + 6] * dt
    b[i + 3] = a[i + 3]
  }
}

export const gravityKernel = `
struct Body { p:vec4f, v:vec4f }
@group(0) @binding(0) var<storage,read> src:array<Body>;
@group(0) @binding(1) var<storage,read_write> dst:array<Body>;
@group(0) @binding(2) var<uniform> settings:vec4f;
@compute @workgroup_size(64)
fn advance(@builtin(global_invocation_id) gid:vec3u){
 let id=gid.x;
 let b=src[id];
 var a=vec3f(0.);
 for(var j=0u;j<arrayLength(&src);j++){
   let r=src[j].p.xyz-b.p.xyz;
   let rr=dot(r,r)+settings.z*settings.z;
   a+=src[j].p.w*r*inverseSqrt(rr)/rr;
 }
 let v=b.v.xyz+a*settings.x*settings.y;
 dst[id].v=vec4f(v,0.);
 dst[id].p=vec4f(b.p.xyz+v*settings.y,b.p.w);
}`
