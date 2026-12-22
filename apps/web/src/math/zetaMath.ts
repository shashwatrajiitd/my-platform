import ordinates from './zetaZeros.json'

// The original decimal strings preserve the LMFDB precision in the source.
// Convert once for floating-point arithmetic at display precision.
export const zeros = ordinates.map(Number)
export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v))
export function smooth(v: number) {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}

export const primesSide = 61
export const spiralSide = 151
export const integerCount = spiralSide * spiralSide
export const divisor = new Uint16Array(integerCount + 1)
export const spiralX = new Int8Array(integerCount + 1)
export const spiralY = new Int8Array(integerCount + 1)
export const sieve = [1]
for (let p = 2; p * p <= integerCount; p++) {
  if (divisor[p]) continue
  if (p <= primesSide) sieve.push(p)
  for (let n = p * p; n <= integerCount; n += p) if (!divisor[n]) divisor[n] = p
}
divisor[1] = 1
let x = 0,
  y = 0,
  dx = 1,
  dy = 0
for (let n = 1; n <= integerCount; n++) {
  spiralX[n] = x
  spiralY[n] = y
  x += dx
  y += dy
  if (x === y || (x < 0 && x === -y) || (x > 0 && x === 1 - y)) {
    const old = dx
    dx = -dy
    dy = old
  }
}

// Find an example directly in this viewport, with no assumption that
// any one diagonal continues to contain primes indefinitely.
function findDiagonal() {
  let best = { slope: 1, offset: 0, primes: 0, cells: 0 }
  for (const slope of [1, -1])
    for (let offset = -36; offset <= 36; offset += 2) {
      let count = 0,
        cells = 0
      for (let n = 1; n <= integerCount; n++) {
        if (spiralX[n] * slope + offset !== spiralY[n]) continue
        cells++
        if (divisor[n] === 0) count++
      }
      if (count > best.primes) best = { slope, offset, primes: count, cells }
    }
  return best
}
export const diagonal = findDiagonal()

// The symmetric von Mangoldt formula evaluated as conjugate zero pairs.
// Each row records the partial sum for ψ₀(x) − x, with the smooth correction
// from ζ'(0)/ζ(0) and the trivial zeros present even at zero pairs.
export const left = 5,
  right = 80,
  samples = 3000
export const chartX = (i: number) => left + (i * (right - left)) / samples
export const jumps: { x: number; size: number }[] = []
for (let p = 2; p <= right; p++) {
  if (divisor[p]) continue
  for (let n = p; n <= right; n *= p) jumps.push({ x: n, size: Math.log(p) })
}
jumps.sort((a, b) => a.x - b.x)
export function exact(x: number) {
  let sum = 0
  for (const jump of jumps) {
    if (jump.x > x) break
    sum += jump.x === x ? jump.size / 2 : jump.size
  }
  return sum
}
let rows: Float64Array[] | undefined
export function partial(count: number) {
  if (!rows) {
    rows = Array.from({ length: zeros.length + 1 }, () => new Float64Array(samples + 1))
    for (let i = 0; i <= samples; i++) {
      const x = chartX(i),
        log = Math.log(x),
        root = Math.sqrt(x)
      let v = -Math.log(2 * Math.PI) - 0.5 * Math.log1p(-1 / (x * x))
      rows[0][i] = v
      for (let k = 0; k < zeros.length; k++) {
        const t = zeros[k]
        v -= (2 * root * (0.5 * Math.cos(log * t) + t * Math.sin(log * t))) / (0.25 + t * t)
        rows[k + 1][i] = v
      }
    }
  }
  return rows[count]
}

export const fieldW = 1081,
  fieldH = 161
// Same grid as scripts/zeta.rs. The pure JS evaluator also gives accurate
// point readings between samples, including at the listed ordinates.
const terms = 22
const logs = Array.from({ length: terms }, (_, n) => Math.log(n + 1))
const bernoulli = [
  1 / 12,
  -1 / 720,
  1 / 30240,
  -1 / 1209600,
  1 / 47900160,
  -691 / 1307674368000,
  1 / 74724249600,
  -3617 / 10670622842880000,
  43867 / 5109094217170944000,
  -174611 / 802857662698291200000,
]
export function zeta(s: number, t: number) {
  if (s === 1 && t === 0) return { real: Infinity, imag: 0 }
  let real = 0,
    imag = 0
  for (let n = 0; n < terms - 1; n++) {
    const r = Math.exp(-s * logs[n]),
      arg = -t * logs[n]
    real += r * Math.cos(arg)
    imag += r * Math.sin(arg)
  }
  const d = terms / ((s - 1) ** 2 + t * t)
  let a = (s - 1) * d + 0.5,
    b = -t * d,
    p = s / terms,
    q = t / terms
  for (let i = 0; i < bernoulli.length; i++) {
    a += p * bernoulli[i]
    b += q * bernoulli[i]
    const u = s + 2 * i + 1,
      m = (u * (u + 1) - t * t) / (terms * terms),
      n = ((2 * u + 1) * t) / (terms * terms)
    const old = p
    p = p * m - q * n
    q = old * n + q * m
  }
  const r = Math.exp(-s * logs[terms - 1]),
    arg = -t * logs[terms - 1]
  const c = r * Math.cos(arg),
    v = r * Math.sin(arg)
  return { real: real + c * a - v * b, imag: imag + c * b + v * a }
}

async function grid() {
  try {
    const res = await fetch('/math/zeta.wasm')
    if (!res.ok) throw Error()
    const { instance } = await WebAssembly.instantiate(await res.arrayBuffer())
    const sample = instance.exports.sample as () => number
    const ptr = sample(),
      memory = instance.exports.memory as WebAssembly.Memory
    return new Float32Array(memory.buffer, ptr, fieldW * fieldH * 2)
  } catch {
    const data = new Float32Array(fieldW * fieldH * 2)
    for (let y = 0; y < fieldH; y++) {
      for (let x = 0; x < fieldW; x++) {
        const k = (x + y * fieldW) * 2
        const { real, imag } = zeta(y / 20 - 3.5, x / 20 - 4)
        data[k] = Number.isFinite(real) ? real : 1e6
        data[k + 1] = imag
      }
      if (y % 20 === 0) await new Promise((r) => setTimeout(r, 0))
    }
    return data
  }
}
let loaded: Promise<Float32Array> | undefined
export function getGrid() {
  return (loaded ??= grid())
}
