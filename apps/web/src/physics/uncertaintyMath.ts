export function intensity(u: number, separation: number, wavelength: number, detector: boolean) {
  const arg = (Math.PI * 0.23 * u) / wavelength
  const envelope = Math.abs(arg) < 1e-8 ? 1 : Math.sin(arg) / arg
  return envelope * envelope * (detector ? 1 : 1 + Math.cos((2 * Math.PI * separation * u) / wavelength))
}

// Crank–Nicolson in ħ = m = 1 units on a finite interval. The left-hand
// tridiagonal factorization is fixed for the entire flight.
export class Packet {
  readonly size = 1023
  readonly dx = 64 / (this.size + 1)
  readonly dt = 0.012
  readonly re = new Float64Array(this.size)
  readonly im = new Float64Array(this.size)
  private readonly b = new Float64Array(this.size)
  private readonly ur = new Float64Array(this.size)
  private readonly ui = new Float64Array(this.size)
  private readonly fr = new Float64Array(this.size)
  private readonly fi = new Float64Array(this.size)
  private readonly off = -this.dt / (4 * this.dx * this.dx)
  time = 0
  x = (i: number) => (i + 1) * this.dx - 32
  constructor(
    readonly height: number,
    readonly width: number,
    readonly k: number,
  ) {
    const off = this.off
    let sum = 0
    for (let i = 0; i < this.size; i++) {
      const x = this.x(i),
        a = Math.exp(-((x + 10) ** 2) / 16)
      this.re[i] = a * Math.cos(k * x)
      this.im[i] = a * Math.sin(k * x)
      sum += a * a * this.dx
      const potential = Math.abs(x) < width / 2 ? height : Math.abs(x) === width / 2 ? height / 2 : 0
      this.b[i] = this.dt * 0.5 * (1 / this.dx ** 2 + potential)
      const r = 1 + (i ? off * this.ui[i - 1] : 0),
        v = this.b[i] - (i ? off * this.ur[i - 1] : 0)
      const factor = off / (r * r + v * v)
      this.ur[i] = factor * v
      this.ui[i] = factor * r
    }
    for (let i = 0; i < this.size; i++) {
      this.re[i] /= Math.sqrt(sum)
      this.im[i] /= Math.sqrt(sum)
    }
  }
  advance(steps: number) {
    const { re, im, fr, fi, ur, ui, off, size } = this
    // (I + i HΔt/2)^−1 (I − i HΔt/2) ψ = 2 (I + i HΔt/2)^−1 ψ − ψ
    for (let j = 0; j < steps; j++) {
      for (let i = 0; i < size; i++) {
        const a = re[i] + (i ? off * fi[i - 1] : 0),
          c = im[i] - (i ? off * fr[i - 1] : 0)
        fr[i] = (ui[i] * a + ur[i] * c) / off
        fi[i] = (ui[i] * c - ur[i] * a) / off
      }
      let x = 0,
        y = 0
      for (let i = size - 1; i >= 0; i--) {
        const t = fr[i] - ur[i] * x + ui[i] * y
        y = fi[i] - ur[i] * y - ui[i] * x
        x = t
        re[i] = 2 * x - re[i]
        im[i] = 2 * y - im[i]
      }
      this.time += this.dt
    }
  }
  probability(start = -Infinity, end = Infinity) {
    let p = 0
    for (let i = 0; i < this.size; i++)
      if (this.x(i) > start && this.x(i) < end) p += this.re[i] ** 2 + this.im[i] ** 2
    return p * this.dx
  }
}

const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1))
function laguerre(k: number, a: number, x: number) {
  let current = 1,
    previous = 0
  for (let j = 0; j < k; j++) {
    const next = ((2 * j + 1 + a - x) * current - (j + a) * previous) / (j + 1)
    previous = current
    current = next
  }
  return current
}
export function radial(n: number, l: number, r: number) {
  const rho = (2 * r) / n
  const scale = (2 / (n * n)) * Math.sqrt(factorial(n - l - 1) / factorial(n + l))
  return scale * Math.exp(-rho * 0.5) * rho ** l * laguerre(n - l - 1, 2 * l + 1, rho)
}
export function tesseral(l: number, m: number, cosTheta: number, phi: number) {
  const a = Math.abs(m)
  const sine = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta))
  let p = 1,
    prev = 0
  for (let j = 1; j <= a; j++) p *= -(2 * j - 1) * sine
  for (let j = a + 1; j <= l; j++) {
    const next = ((2 * j - 1) * cosTheta * p - (j + a - 1) * prev) / (j - a)
    prev = p
    p = next
  }
  const azimuth = m === 0 ? 1 : Math.SQRT2 * (m < 0 ? Math.sin(a * phi) : Math.cos(a * phi))
  return azimuth * p * Math.sqrt((((2 * l + 1) / (4 * Math.PI)) * factorial(l - a)) / factorial(l + a))
}
