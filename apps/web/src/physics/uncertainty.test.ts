import { describe, expect, it } from 'vitest'
import { intensity, Packet, radial, tesseral } from './uncertaintyMath'

describe('Quantum measurements', () => {
  it('removes the dark bands but preserves the diffraction envelope for distinguishable paths', () => {
    const d = 1.2,
      w = 0.09,
      u = w / (2 * d)
    expect(intensity(0, d, w, false)).toBe(2)
    expect(intensity(u, d, w, false)).toBeCloseTo(0, 12)
    expect(intensity(u, d, w, true)).toBeGreaterThan(0.9)
    for (const detector of [true, false]) expect(intensity(w / 0.23, d, w, detector)).toBeCloseTo(0, 12)
  })
  it('conserves total probability and transmits less through a wider barrier', () => {
    const run = (height: number, width: number) => {
      const packet = new Packet(height, width, 2.5)
      expect(packet.probability()).toBeCloseTo(1, 12)
      expect(packet.probability(width / 2)).toBeLessThan(0.000001)
      packet.advance(610)
      expect(packet.probability()).toBeCloseTo(1, 10)
      return packet.probability(width / 2)
    }
    expect(run(0, 1)).toBeGreaterThan(0.995)
    const thin = run(4.1, 1)
    expect(thin).toBeGreaterThan(0.05)
    expect(thin).toBeLessThan(0.4)
    expect(run(4.1, 2)).toBeLessThan(thin)
  })
  it('normalizes the full set of radial and real angular basis functions', () => {
    for (let n = 1; n <= 4; n++)
      for (let l = 0; l < n; l++) {
        let norm = 0
        for (let i = 0; i < 6000; i++) {
          const r = (i + 0.5) * 0.02
          norm += (r * radial(n, l, r)) ** 2 * 0.02
        }
        expect(norm).toBeCloseTo(1, 6)
        for (let m = -l; m <= l; m++) {
          let angular = 0,
            product = 0
          // Four-point Gauss–Legendre integrates polynomials through degree 7,
          // covering squared associated Legendre factors for angular order ≤ 3.
          const delta = 2 * Math.sqrt(6 / 5)
          const outer = Math.sqrt((3 + delta) / 7),
            inner = Math.sqrt((3 - delta) / 7)
          const nodes = [-outer, -inner, inner, outer]
          for (let j = 0; j < nodes.length; j++)
            for (let k = 0; k < 12; k++) {
              const z = nodes[j],
                phi = (Math.PI * k) / 6
              const weight = (18 + (j === 0 || j === 3 ? -1 : 1) * Math.sqrt(30)) / 36
              const a = tesseral(l, m, z, phi)
              angular += weight * a * a
              if (m > 0) product += weight * a * tesseral(l, -m, z, phi)
            }
          expect((angular * Math.PI) / 6).toBeCloseTo(1, 12)
          expect(product).toBeCloseTo(0, 9)
        }
      }
  })
})
