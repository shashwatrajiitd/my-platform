import { describe, it, expect } from 'vitest'
import { horizon, photonRadius, lapse, tracePhoton, innerOrbit } from './singularityMath'
describe('Kerr orbits in geometric units', () => {
  it('recovers the Schwarzschild horizon, light orbit, stable orbit and stationary clock', () => {
    expect(horizon(0)).toBe(2)
    expect(photonRadius(0)).toBeCloseTo(3, 12)
    expect(innerOrbit(0)).toBe(6)
    for (const r of [2.1, 3.5, 10, 1000]) expect(lapse(r, 0, 0.68)).toBeCloseTo(Math.sqrt(1 - 2 / r), 12)
  })
  it('reverses the co-rotating orbit when the spin changes sign', () => {
    expect(photonRadius(0.8, 1)).toBeCloseTo(photonRadius(-0.8, -1), 12)
    expect(innerOrbit(0.9)).toBeCloseTo(2.320883, 5)
    expect(innerOrbit(-0.9)).toBeCloseTo(8.717352, 5)
    expect(horizon(0.9)).toBeCloseTo(horizon(-0.9), 12)
  })
  it('separates capture and escape at the equatorial critical impact parameter', () => {
    for (const a of [-0.9, 0, 0.2, 0.6, 0.95]) {
      const threshold = a + photonRadius(a) ** 1.5
      const low = tracePhoton(a, threshold - 0.001),
        high = tracePhoton(a, threshold + 0.001)
      expect(low.outcome).toBe('Captured')
      expect(high.outcome).toBe('Escaped')
      expect(high.closest).toBeGreaterThan(photonRadius(a))
      expect(high.points.length).toBeGreaterThan(500)
    }
  })
  it('matches radial turning points of the Schwarzschild cubic', () => {
    for (const b of [5.2, 6, 7, 8, 9]) {
      const r = tracePhoton(0, b).closest
      expect(1 - (b * b) / (r * r) + (2 * b * b) / r ** 3).toBeCloseTo(0, 4)
    }
  })
})
