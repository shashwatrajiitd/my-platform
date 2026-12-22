import { describe, it, expect } from 'vitest'
import { rk4, systems, type Point3 } from './chaosMath'
import { seedField, presets, width, height } from './emergenceField'
import { radiusAt } from './flowTransport'
import { feature } from './flowSketches'

describe('nonlinear gallery', () => {
  it('holds the nonzero Lorenz equilibrium fixed', () => {
    const s = systems[0],
      p = s.params.map((x) => x[1])
    const x = Math.sqrt(p[2] * (p[1] - 1))
    const point: Point3 = [x, x, p[1] - 1]
    expect(rk4(s, p, point)).toEqual(point)
  })
  it('separates tiny perturbations during the Lorenz reveal', () => {
    const s = systems[0],
      p = s.params.map((row) => row[1])
    let a = s.start,
      b: Point3 = [a[0] + 1e-5, a[1], a[2]]
    for (let i = 0; i < 3200; i++) {
      a = rk4(s, p, a)
      b = rk4(s, p, b)
    }
    expect(Math.hypot(...a.map((x, i) => x - b[i]))).toBeGreaterThan(1)
  })
  for (const s of systems)
    it('keeps the ' + s.name + ' preset bounded', () => {
      const params = s.params.map((row) => row[1])
      let p = s.start,
        max = 0
      for (let n = 0; n < 38000; n++) {
        p = rk4(s, params, p)
        max = Math.max(max, Math.hypot(...p))
      }
      expect(max).toBeGreaterThan(1)
      expect(max).toBeLessThan(100)
    })
  it('seeds a bounded two-channel concentration field for every pattern', () => {
    for (const [i] of presets.entries()) {
      const a = seedField(false, i)
      expect(a.length).toBe(width * height * 2)
      expect(a.every((v) => v >= 0 && v <= 1)).toBe(true)
      expect(a.some((v, k) => k % 2 === 1 && v > 0.75)).toBe(true)
    }
  })
  it('maps equal area quantiles in order for radial transport', () => {
    const hole = 0.65
    let last = 0
    for (let i = 0; i <= 100; i++) {
      const r = radiusAt(Math.sqrt(i / 100), hole)
      expect(r).toBeGreaterThan(last)
      expect((r * r - hole * hole) / (1 - hole * hole)).toBeCloseTo(i / 100, 10)
      last = r
    }
  })
  it('folds opposite inputs together to separate the center from the outer ring', () => {
    expect(feature(0.4)).toBeCloseTo(feature(-0.4), 12)
    expect(feature(0.2) + feature(0.2)).toBeGreaterThan(0.32)
    expect(feature(0.8) + feature(0)).toBeLessThan(0.32)
  })
})
