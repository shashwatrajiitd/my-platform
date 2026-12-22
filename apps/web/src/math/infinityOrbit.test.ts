import { it, expect } from 'vitest'
import { referenceOrbit, perturb, orbitLimit } from './infinityOrbit'

it('preserves nearby escape times well below ordinary single precision', () => {
  // Independent direct iteration with 110 decimal digits, bailout radius 8.
  const expected = [
    [609.68638999, 586.01894906],
    [131.52563309, 131.68765027],
    [738.3029584, 722.34301151],
  ]
  for (const [i, values] of expected.entries()) {
    const { out } = referenceOrbit(i)
    const step = 2 ** -54
    const a = perturb(out, step, 0, orbitLimit)
    const b = perturb(out, 2 * step, -step, orbitLimit)
    expect(Math.abs(a - values[0])).toBeLessThan(0.01)
    expect(Math.abs(b - values[1])).toBeLessThan(0.01)
    expect(perturb(out, step, 0, 80)).toBe(0)
  }
})
