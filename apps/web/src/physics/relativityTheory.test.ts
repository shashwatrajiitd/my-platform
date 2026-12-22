import { describe, it, expect } from 'vitest'
import { lorentz, doppler, aberrate, speeds, twins, apparentX } from './relativityTheory'
describe('flight instruments', () => {
  it('matches all six constant-speed comparisons', () => {
    expect(speeds.map((v) => lorentz(v).toFixed(2))).toEqual([
      '1.15',
      '2.29',
      '7.09',
      '22.37',
      '70.71',
      '707.11',
    ])
  })
  it('inverts aberration and preserves the forward and backward directions', () => {
    for (const b of speeds) {
      expect(aberrate(b, 0)).toBe(b)
      expect(aberrate(b, 1)).toBe(1)
      expect(aberrate(b, -1)).toBe(-1)
      expect(aberrate(-b, aberrate(b, 0.37))).toBeCloseTo(0.37, 8)
      expect(doppler(b, 1) * doppler(b, -1)).toBeCloseTo(1, 10)
    }
  })
  it('reunites the twins, preserving proper time on each inertial leg', () => {
    for (const b of speeds) {
      const halfway = twins(b, 0.5),
        reunion = twins(b, 1)
      expect(halfway.earth ** 2 - halfway.x ** 2).toBeCloseTo(0.25, 8)
      expect(reunion.now).toBeCloseTo(lorentz(b), 11)
      expect(reunion.x).toBe(0)
      expect(halfway.now).toBeGreaterThan(twins(b, 0.4999).now)
    }
  })
  it('draws together only vertices whose light reaches the observer at the same time', () => {
    for (const b of speeds)
      for (const x of [-1.7, 0.65, 1.85]) {
        const observed = apparentX(b, 8, x, 0.5, -0.32)
        const emitted = (observed - x / lorentz(b)) / b
        expect(emitted + Math.hypot(observed, 0.5, 8.32)).toBeCloseTo(8, 10)
      }
  })
})
