import { describe, it, expect } from 'vitest'
import { spectrum, endpoint, resample, type Point } from './fourier'
describe('complex Fourier drawing', () => {
  it('recovers a signed frequency and an offset', () => {
    const path: Point[] = Array.from({ length: 64 }, (_, i) => [
      0.2 + Math.cos((-6 * Math.PI * i) / 64),
      Math.sin((-6 * Math.PI * i) / 64),
    ])
    const result = spectrum(path)
    expect(result[0].n).toBe(-3)
    expect(result[0].radius).toBeCloseTo(1, 10)
    expect(result[1].n).toBe(0)
    expect(result[1].x).toBeCloseTo(0.2, 10)
  })
  it('reconstructs every point of an irregular stroke', () => {
    const samples = resample([
      [0, 0],
      [0.2, 0.32],
      [0.2, 0.32],
      [0.4, -0.4],
      [-0.7, 0.5],
    ])
    const coeff = spectrum(samples)
    const errors = samples.map(([x, y], i) => {
      const [u, v] = endpoint(coeff, i / 512)
      return Math.hypot(x - u, y - v)
    })
    expect(Math.max(...errors)).toBeLessThan(1e-11)
  })
})
