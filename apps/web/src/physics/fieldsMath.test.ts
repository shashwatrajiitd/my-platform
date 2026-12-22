import { describe, expect, it } from 'vitest'
import { dipole, electricAt, electricLines } from './fieldsMath'

describe('Field geometry', () => {
  const a = { x: -1, y: 0, z: 0, q: 1 },
    b = { x: 1, y: 0, z: 0, q: -1 }
  it('adds opposite fields and cancels equal ones at the midpoint', () => {
    const v = new Float64Array(3)
    electricAt(a, b, 0, 0, 0, v)
    expect(v[0]).toBeCloseTo(2, 3)
    expect(v[1]).toBe(0)
    expect(v[2]).toBe(0)
    electricAt(a, { ...b, q: 1 }, 0, 0, 0, v)
    expect([...v]).toEqual([0, 0, 0])
  })
  it('seeds in proportion to magnitude and follows tangents in the correct direction', () => {
    const strong = { ...a, q: 2 },
      count = 96,
      steps = 88
    const data = new Float32Array(count * steps * 3),
      v = new Float64Array(3)
    const split = electricLines(strong, b, data, count, steps)
    expect(split).toBe(64)
    expect(data.every(Number.isFinite)).toBe(true)
    for (let i = 0; i < count; i++) {
      const p = i * steps * 3
      electricAt(strong, b, data[p], data[p + 1], data[p + 2], v)
      const dot = v.reduce((s, u, j) => s + u * (data[p + j + 3] - data[p + j]), 0)
      expect(Math.sign(dot)).toBe(i < split ? 1 : -1)
    }
  })
  it('remains finite where two equal, opposite charges coincide', () => {
    const points = new Float32Array(32 * 88 * 3)
    electricLines(a, { ...a, q: -1 }, points, 32, 88)
    expect(points.every(Number.isFinite)).toBe(true)
  })
  it('returns to the axis along a dipole line with the prescribed equatorial radius', () => {
    expect(Math.hypot(...dipole(0, 4, 0.22))).toBe(0)
    expect(Math.hypot(...dipole(Math.PI / 6, 4, 0.22))).toBeCloseTo(1, 12)
    expect(Math.hypot(...dipole(Math.PI / 2, 4, 0.22))).toBeCloseTo(4, 12)
    expect(Math.hypot(...dipole(Math.PI, 4, 0.22))).toBeCloseTo(0, 12)
  })
})
