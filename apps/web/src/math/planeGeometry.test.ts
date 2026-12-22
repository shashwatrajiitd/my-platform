import { expect, it } from 'vitest'
import { diskMove, tessellation, rhombs, type Vector } from './planeGeometry'

it('moves a point within the disk and recovers it under the inverse motion', () => {
  const z: Vector = [0.45, -0.77],
    a: Vector = [-0.71, 0.68]
  const moved = diskMove(z, a),
    [x, y] = diskMove(moved, [-a[0], -a[1]])
  expect(Math.hypot(...moved)).toBeLessThan(1)
  expect(x).toBeCloseTo(z[0], 12)
  expect(y).toBeCloseTo(z[1], 12)
})

it.each([
  [7, 3],
  [8, 3],
  [5, 4],
  [4, 5],
])('gives each vertex of the central %i-gon exactly %i incident faces', (p, q) => {
  const cells = tessellation(p, q)
  expect(cells.filter((c) => c.level === 1)).toHaveLength(p)
  for (let k = 0; k < p; k++) {
    const [x, y] = cells[0].shape[k * 10]
    const incident = cells.filter((c) => c.shape.some(([u, v]) => Math.hypot(x - u, y - v) < 1e-7))
    expect(incident).toHaveLength(q)
  }
})

it('joins every interior Penrose edge to a second unit rhombus', () => {
  const edges = new Map<string, number>()
  const label = (x: number, y: number) => Math.round(x * 1e6) + ',' + Math.round(y * 1e6)
  for (const {
    x,
    y,
    u: [a, b],
    v: [c, d],
  } of rhombs(0, 0, 7)) {
    const points = [
      [x, y],
      [x + a, y + b],
      [x + a + c, y + b + d],
      [x + c, y + d],
    ]
    for (let i = 0; i < 4; i++) {
      const [X, Y] = points[i],
        [U, V] = points[(i + 1) % 4]
      if (Math.hypot(X, Y) > 6) continue
      if (Math.hypot(U, V) > 6) continue
      const key = [label(X, Y), label(U, V)].sort().join('/')
      edges.set(key, (edges.get(key) ?? 0) + 1)
    }
  }
  expect(edges.size).toBeGreaterThan(150)
  expect(new Set(edges.values())).toEqual(new Set([2]))
})
