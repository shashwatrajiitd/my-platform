import { it, expect } from 'vitest'
import { correlations, disorder, score, system, refract, unit, vibration, trace } from './experimentMath'
it('recovers the maximal Bell score and the collinear case', () => {
  expect(score(correlations(22.5))).toBeCloseTo(Math.SQRT2 * 2, 12)
  expect(score(correlations(0))).toBeCloseTo(2, 12)
})
it('measures coarse grained entropy of two cells', () => {
  expect(disorder(1)).toBe(0)
  expect(disorder(0.5)).toBeCloseTo(Math.LN2, 12)
})
it('returns to the figure eight after a period and conserves momentum', () => {
  const { q, v, advance } = system(1, false),
    start = q.slice()
  for (let i = 0; i < 12652; i++) advance(0.0005)
  expect(Math.max(...q.map((x, j) => Math.abs(x - start[j])))).toBeLessThan(0.002)
  expect(v[0] + v[2] + v[4]).toBeCloseTo(0, 10)
  expect(v[1] + v[3] + v[5]).toBeCloseTo(0, 10)
})
it('keeps equal modes antisymmetric across a nodal line', () => {
  expect(vibration(0.29, 0.29, 6, false, 0)).toBeCloseTo(0, 10)
  expect(vibration(0.3, 0.876, 6, false, 0)).toBeCloseTo(-vibration(0.876, 0.3, 6, false, 0), 10)
})
it('refracts by Snell’s law, reflects above the critical angle and exits a slab parallel', () => {
  expect(refract(unit(1, 1), [0, 1], 1 / 1.33).dir[0]).toBeCloseTo(Math.SQRT1_2 / 1.33, 10)
  expect(refract(unit(1, 1), [0, 1], 1.51).reflected).toBe(true)
  const p = trace(
    [0.2, -1],
    unit(0.1, 1),
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    1.5,
  )
  expect(p).toHaveLength(4)
  expect((p[3][0] - p[2][0]) / (p[3][1] - p[2][1])).toBeCloseTo(0.1, 10)
})
