import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  chartX,
  diagonal,
  divisor,
  exact,
  fieldH,
  fieldW,
  integerCount,
  partial,
  primesSide,
  samples,
  spiralSide,
  spiralX,
  spiralY,
  zeros,
  zeta,
} from './zetaMath'

describe('Order · primes and zeros', () => {
  it('sieves each composite on its first prime factor and arranges each integer once', () => {
    expect(divisor[1]).toBe(1)
    expect(divisor[11 * 17]).toBe(11)
    expect(divisor[59 * 59]).toBe(59)
    expect(divisor.slice(1, primesSide * primesSide + 1).filter((d) => !d)).toHaveLength(519)
    const cells = new Set<number>()
    for (let n = 1; n <= integerCount; n++) {
      const x = spiralX[n],
        y = spiralY[n]
      cells.add(x + y * spiralSide)
      if (n > 1 && Math.abs(x - spiralX[n - 1]) + Math.abs(y - spiralY[n - 1]) !== 1)
        throw Error('Spiral broke at ' + n)
    }
    expect(cells.size).toBe(integerCount)
    expect(diagonal).toMatchObject({ primes: 59, cells: 145 })
  })

  it('evaluates the continuation on both sides of the critical strip', () => {
    expect(zeta(2, 0).real).toBeCloseTo(Math.PI ** 2 / 6, 12)
    expect(zeta(1, 0).real).toBe(Infinity)
    expect(zeta(0, 0).real).toBeCloseTo(-0.5, 12)
    expect(zeta(-1, 0).real).toBeCloseTo(-1 / 12, 10)
    expect(zeta(-2, 0).real).toBeCloseTo(0, 10)
    expect(zeros).toHaveLength(256)
    for (const t of zeros.slice(0, 10)) {
      const { real, imag } = zeta(0.5, t)
      expect(Math.hypot(real, imag)).toBeLessThan(1e-9)
    }
  })

  it('samples the same surface with Rust/WASM and the JS fallback', () => {
    const bytes = readFileSync(new URL('../../public/math/zeta.wasm', import.meta.url))
    const wasm = new WebAssembly.Instance(new WebAssembly.Module(bytes))
    const ptr = (wasm.exports.sample as () => number)()
    const memory = wasm.exports.memory as WebAssembly.Memory
    const grid = new Float32Array(memory.buffer, ptr, fieldW * fieldH * 2)
    for (const s of [-3.5, -2, 0, 0.5, 1, 2, 4.5])
      for (const t of [-4, 0, 14.15, 25.05, 50]) {
        const k = 2 * (Math.round((s + 3.5) * 20) * fieldW + Math.round((t + 4) * 20))
        const { real, imag } = zeta(s, t)
        if (Number.isFinite(real)) {
          const scaledError =
            Math.hypot(real - grid[k], imag - grid[k + 1]) / Math.max(1, Math.hypot(real, imag))
          expect(scaledError).toBeLessThan(1e-7)
        } else expect(grid[k]).toBe(1e6)
      }
  })

  it('uses the midpoint at a prime-power jump, and resolves fluctuations as pairs accumulate', () => {
    expect(exact(4)).toBeCloseTo(1.5 * Math.log(2) + Math.log(3), 12)
    expect(exact(6)).toBeCloseTo(Math.log(60), 12)
    const errors = [0, 8, 64, 256].map((n) => {
      const squared = partial(n).reduce((acc, v, i) => {
        const x = chartX(i)
        return acc + (v + x - exact(x)) ** 2
      }, 0)
      return Math.sqrt(squared / (samples + 1))
    })
    expect(errors[0]).toBeGreaterThan(1.3)
    expect(errors[3]).toBeLessThan(0.3)
    for (let i = 1; i < errors.length; i++) expect(errors[i]).toBeLessThan(errors[i - 1])
  })
})
