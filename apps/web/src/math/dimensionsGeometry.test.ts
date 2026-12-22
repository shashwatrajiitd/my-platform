import { describe, it, expect } from 'vitest'
import { Matrix4 } from 'three'
import {
  cubeEdges,
  hopf,
  hypercube,
  klein,
  rotation4,
  sectionRadius,
  starting,
  tau,
} from './dimensionsGeometry'

describe('four-dimensional gallery geometry', () => {
  it('doubles the vertex count at each extrusion and joins only adjacent vertices', () => {
    for (let n = 0; n <= 4; n++) {
      const pts = hypercube({ ...starting, stage: 'Build', dimension: n })
      expect(pts).toHaveLength(2 ** n)
      expect(cubeEdges.filter(([, b]) => b < pts.length)).toHaveLength(n * 2 ** (n - 1))
    }
    for (const [a, b, axis] of cubeEdges) expect(a ^ b).toBe(1 << axis)
  })
  it('composes all six rotation planes without scaling or reflection', () => {
    const m = rotation4([0.21, 2.45, 0.56, 0.7, -0.2, -1.5])
    const gram = m.clone().transpose().multiply(m)
    expect(m.determinant()).toBeCloseTo(1, 11)
    gram.elements.forEach((v, i) => expect(v).toBeCloseTo(new Matrix4().elements[i], 11))
  })
  it('keeps the Hopf base point constant after lifting a projected fiber back to S³', () => {
    const eta = 0.47,
      phi = 0.8
    for (let i = 0; i <= 64; i++) {
      const [x, y, z] = hopf((tau * i) / 64, eta, phi)
      const k = 2 / (1 + x * x + y * y + z * z)
      const [a, b, c, d] = [x * k, y * k, z * k, 1 - k]
      expect(a * a + b * b + c * c + d * d).toBeCloseTo(1, 12)
      expect(2 * (a * c + b * d)).toBeCloseTo(Math.sin(2 * eta) * Math.cos(phi), 12)
      expect(2 * (a * d - b * c)).toBeCloseTo(Math.sin(2 * eta) * Math.sin(phi), 12)
      expect(a * a + b * b - c * c - d * d).toBeCloseTo(Math.cos(2 * eta), 12)
    }
  })
  it('reverses the transverse coordinate along the Klein seam', () => {
    const a = klein(0, 1.3),
      b = klein(tau, -1.3)
    a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 12))
  })
  it('recovers the radius of the equatorial, intermediate and polar sections', () => {
    expect(sectionRadius(0)).toBe(1)
    expect(sectionRadius(0.6)).toBeCloseTo(0.8)
    expect(sectionRadius(-0.6)).toBeCloseTo(0.8)
    expect(sectionRadius(1)).toBe(0)
  })
})
