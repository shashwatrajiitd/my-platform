// Periodic after a finite prefix. Newton refinement of z[n+p](c) - z[n](c)
// on the three boundary orbits gives us stable, repeatable zoom destinations.
const points = [
  [
    '-0.7450149435472435217638536632837278421614195248873487654',
    '0.1129995834971255044325594471989428548715768794693394007',
  ],
  [
    '-0.1010963638456221610257854457386225654638054428262534839',
    '0.95628651080914150077109605772997743580983333651052917',
  ],
  [
    '-0.7746808130282357872977241285558364195976667991084845176',
    '-0.1374168071547915821518499994058217334405157246490581842',
  ],
]

export const orbitLimit = 1024
const bits = 160n
const unit = 1n << bits
function fixed(decimal: string) {
  const [whole, fraction] = decimal.split('.')
  return (BigInt(whole + fraction) * unit) / 10n ** BigInt(fraction.length)
}

// Retain all 160 fractional bits between reference steps. The GPU receives
// rounded values but never has to add its tiny pixel offsets to the center.
export function referenceOrbit(destination: number) {
  const [cx, cy] = points[destination].map(fixed)
  let x = 0n,
    y = 0n
  const out = new Float32Array((orbitLimit + 1) * 2)
  for (let i = 1; i <= orbitLimit; i++) {
    const next = ((x * x - y * y) >> bits) + cx
    y = ((2n * x * y) >> bits) + cy
    x = next
    // A reference may itself escape when its finite precision is exhausted.
    // Rebase to the zeroth term before the following step in that case.
    out[2 * i] = Number(x) / Number(unit)
    out[2 * i + 1] = Number(y) / Number(unit)
    if (x * x + y * y > 256n * unit * unit) break
  }
  return { out, center: [Number(cx) / Number(unit), Number(cy) / Number(unit)] }
}

export function offsetAtZoom(center: number[], depth: number) {
  const easing = Math.pow(2, -1.45 * depth)
  return [(-0.61 - center[0]) * easing, -center[1] * easing]
}

// Same delta recurrence on the CPU for the fallback and numerical tests.
export function perturb(orbit: Float32Array, dx: number, dy: number, iterations: number) {
  let x = 0,
    y = 0,
    k = 0
  for (let i = 0; i < iterations; i++) {
    const real = (2 * orbit[k] + x) * x - (2 * orbit[k + 1] + y) * y + dx
    y = 2 * (orbit[k] * y + orbit[k + 1] * x + x * y) + dy
    x = real
    k += 2
    const ax = orbit[k] + x,
      ay = orbit[k + 1] + y,
      r2 = ax * ax + ay * ay
    if (r2 > 64) return i + 2 - Math.log2(Math.log2(r2) * 0.5)
    if (r2 < x * x + y * y || Math.abs(orbit[k]) > 10 || Math.abs(orbit[k + 1]) > 10) {
      x = ax
      y = ay
      k = 0
    }
  }
  return 0
}
