export type Vector = [number, number]
const tau = Math.PI * 2
const { cos, sin, PI, sqrt } = Math
export function diskMove([x, y]: Vector, [a, b]: Vector): Vector {
  const u = 1 + a * x + b * y,
    v = a * y - b * x,
    d = u * u + v * v
  return [((a + x) * u + (y + b) * v) / d, ((y + b) * u - (a + x) * v) / d]
}
export function tessellation(p: number, q: number) {
  const distance = sqrt(1 - (sin(PI / p) / cos(PI / q)) ** 2)
  const center = 1 / distance,
    radius = sqrt(center * center - 1)
  const r = sqrt(cos(PI / p + PI / q) / cos(PI / p - PI / q))
  const half = Math.atan2(r * sin(PI / p), center - r * cos(PI / p))
  const disk: { pos: Vector; angle: number; level: number }[] = [{ pos: [0, 0], angle: 0, level: 0 }]
  const visited = new Set(['0/0'])
  const cells: { shape: Vector[]; inner: Vector[]; level: number; pos: Vector }[] = []
  for (const { pos, angle, level } of disk) {
    const [a, b] = pos,
      extent = 1 - a * a - b * b
    const shape: Vector[] = [],
      inner: Vector[] = []
    for (let j = 0; j < p; j++) {
      const t = angle + (j * tau) / p,
        c = cos(t),
        s = sin(t)
      const steps = extent < 0.026 ? 1 : extent < 0.15 ? 3 : 10
      for (let k = 0; k < steps; k++) {
        const theta = ((k / steps) * 2 - 1) * half
        const m = center - radius * cos(theta),
          n = radius * sin(theta)
        shape.push(diskMove([m * c - n * s, m * s + n * c], pos))
      }
      const x = c * distance,
        y = s * distance
      inner.push(
        diskMove([r * 0.85 * cos(t - PI / p), r * 0.85 * sin(t - PI / p)], pos),
        diskMove([r * 0.26 * c, r * 0.26 * s], pos),
      )
      const z = diskMove([x, y], pos)
      if (z[0] * z[0] + z[1] * z[1] > 0.991 || disk.length > 2800) continue
      const key = Math.round(z[0] * 1e6) + '/' + Math.round(z[1] * 1e6)
      if (visited.has(key)) continue
      visited.add(key)
      disk.push({
        pos: z,
        angle: t + PI - 2 * Math.atan2(a * y - b * x, 1 + a * x + b * y),
        level: level + 1,
      })
    }
    cells.push({ shape, inner, level, pos })
  }
  return cells
}

// de Bruijn's pentagrid. Every crossing of two grid lines gives one dual rhombus.
const axes = Array.from({ length: 5 }, (_, j): Vector => [cos((tau * j) / 5), sin((tau * j) / 5)])
const shift = [0.127, 0.317, -0.277, 0.169, -0.336]
export function rhombs(cx: number, cy: number, reach: number) {
  const result: { x: number; y: number; u: Vector; v: Vector; wide: boolean; family: number }[] = []
  const offsets = axes.map(([x, y], i) => Math.round(0.4 * (cx * x + cy * y) + shift[i]))
  const radius = Math.ceil(0.4 * reach + 4)
  for (let i = 0; i < 5; i++)
    for (let j = i + 1; j < 5; j++) {
      const [a, b] = axes[i],
        [d, e] = axes[j],
        det = a * e - b * d
      for (let m = offsets[i] - radius; m <= offsets[i] + radius; m++)
        for (let n = offsets[j] - radius; n <= offsets[j] + radius; n++) {
          const s = m - shift[i],
            t = n - shift[j]
          const px = (s * e - b * t) / det,
            py = (a * t - d * s) / det
          let x = 0,
            y = 0
          for (let k = 0; k < 5; k++) {
            const [u, v] = axes[k],
              mult = k === i ? m : k === j ? n : Math.ceil(px * u + py * v + shift[k])
            x += u * mult
            y += v * mult
          }
          if (Math.abs(x - cx) > reach + 2 || Math.abs(y - cy) > reach + 2) continue
          result.push({ x, y, u: axes[i], v: axes[j], wide: j - i === 1 || j - i === 4, family: i + j })
        }
    }
  return result
}
