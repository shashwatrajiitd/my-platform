import * as T from 'three'
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js'
import { curvature, geodesic, legendre, torus } from './solidsMath'

export type Parameters = {
  film: boolean
  period: number
  neck: number
  knot: number
  thickness: number
  degree: number
  order: number
  angle: number
  length: number
}

export const knots = [
  ['Trefoil', 2, 3],
  ['Cinquefoil', 2, 5],
  ['Torus (3,4)', 3, 4],
  ['Torus (3,7)', 3, 7],
  ['Torus (5,8)', 5, 8],
] as const

const tau = Math.PI * 2
const white = 0xfffaf0
function material(color: number, vertexColors = false) {
  return new T.MeshPhysicalMaterial({
    color,
    vertexColors,
    metalness: 0.48,
    roughness: 0.21,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    side: T.DoubleSide,
    iridescence: 0.24,
    iridescenceThicknessRange: [180, 540],
  })
}

function colorize(
  geometry: T.BufferGeometry,
  paint: (point: T.Vector3, index: number) => T.Color,
  limit = geometry.attributes.position.count,
) {
  const colors = new Float32Array(limit * 3)
  const p = new T.Vector3()
  for (let i = 0; i < limit; i++)
    paint(p.fromBufferAttribute(geometry.attributes.position, i), i).toArray(colors, 3 * i)
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
}

function surface(rows: number, cols: number, point: (u: number, v: number) => number[]) {
  const coords = [],
    triangles = []
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      coords.push(...point(i / rows, j / cols))
      const k = i * (cols + 1) + j,
        d = k + cols + 1
      if (i < rows && j < cols) triangles.push(k, d, k + 1, k + 1, d, d + 1)
    }
  const g = new T.BufferGeometry()
  g.setIndex(triangles)
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.computeVertexNormals()
  return g
}

function drawFilm(group: T.Group, p: Parameters) {
  if (!p.film) {
    // Trigonometric nodal approximation, distinct from the exact minimal gyroid.
    const n = 42
    const mesh = new MarchingCubes(n, material(white, true), false, false, 52000)
    mesh.isolation = 0
    const values = Array.from({ length: n }, (_, i) => (i / (n - 1) - 0.5) * tau * p.period)
    const s = values.map(Math.sin),
      c = values.map(Math.cos)
    for (let z = 0; z < n; z++)
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          mesh.setCell(x, y, z, s[x] * c[y] + s[y] * c[z] + s[z] * c[x])
        }
    mesh.update()
    colorize(
      mesh.geometry,
      (q) => new T.Color().setHSL(0.53 + 0.19 * q.z + 0.08 * q.x, 0.8, 0.56),
      mesh.count,
    )
    mesh.scale.setScalar(1.05)
    group.add(mesh)
    return
  }
  const r = p.neck,
    h = 0.72
  const film = surface(144, 58, (u, v) => {
    const z = h * (2 * v - 1),
      a = r * Math.cosh(z / r)
    return [a * Math.cos(tau * u), a * Math.sin(tau * u), z]
  })
  colorize(film, (q) => new T.Color().setHSL(0.6 + 0.19 * Math.cos(4 * q.z) + 0.14 * q.y, 0.8, 0.63))
  const glass = material(white, true)
  glass.metalness = 0.23
  glass.roughness = 0.13
  glass.iridescence = 1
  glass.transparent = true
  glass.opacity = 0.68
  glass.depthWrite = false
  group.add(new T.Mesh(film, glass))
  for (const sign of [-1, 1]) {
    const ring = new T.Mesh(new T.TorusGeometry(r * Math.cosh(h / r), 0.033, 12, 132), material(0xffae56))
    ring.position.z = sign * h
    group.add(ring)
  }
}

function drawKnot(group: T.Group, p: Parameters) {
  const [, a, b] = knots[p.knot]
  class Path extends T.Curve<T.Vector3> {
    constructor() {
      super()
    }
    getPoint(s: number) {
      return new T.Vector3(...torus(s * tau * a, s * tau * b))
    }
  }
  const path = new Path()
  path.arcLengthDivisions = 1800
  const tube = new T.TubeGeometry(path, 550, p.thickness, 20, true)
  const { uv } = tube.attributes
  colorize(tube, (_, i) => new T.Color().setHSL((0.04 + uv.getX(i) * 2) % 1, 0.9, 0.54))
  group.add(new T.Mesh(tube, material(white, true)))
  return (t: number) => path.getPointAt(t)
}

function drawHarmonic(group: T.Group, p: Parameters) {
  const n = 126
  const l = p.degree,
    m = p.order
  const basis = Array.from({ length: n + 1 }, (_, i) => legendre(l, m, Math.cos((Math.PI * i) / n)))
  const max = Math.max(...basis.map(Math.abs))
  const field: number[] = []
  const shape = surface(212, n, (u, v) => {
    const f = (basis[Math.round(n * v)] * Math.cos(tau * u * m)) / max
    const r = Math.max(0.0005, Math.abs(f)) * 1.54
    field.push(f)
    return [
      r * Math.cos(tau * u) * Math.sin(Math.PI * v),
      r * Math.sin(tau * u) * Math.sin(Math.PI * v),
      r * Math.cos(Math.PI * v),
    ]
  })
  const cool = new T.Color('#31ceff'),
    hot = new T.Color('#ff9144')
  colorize(shape, (_, i) =>
    (field[i] < 0 ? cool : hot).clone().multiplyScalar(0.36 + 0.64 * Math.abs(field[i])),
  )
  const finish = material(white, true)
  finish.metalness = 0.19
  finish.roughness = 0.29
  group.add(new T.Mesh(shape, finish))
}

function drawGeodesic(group: T.Group, p: Parameters) {
  const surfaceMesh = surface(132, 76, (u, v) => torus(u * tau, v * tau))
  const low = new T.Color(0x267ce3),
    high = new T.Color(0xe74856),
    flat = new T.Color(0x9292a7)
  colorize(surfaceMesh, (_, i) => {
    const k = curvature(((i % 77) * tau) / 76)
    return flat.clone().lerp(k < 0 ? low : high, k < 0 ? k / curvature(Math.PI) : k / curvature(0))
  })
  const coat = material(white, true)
  coat.metalness = 0.17
  coat.roughness = 0.36
  coat.iridescence = 0
  group.add(new T.Mesh(surfaceMesh, coat))
  const path = geodesic((p.angle * tau) / 360, p.length)
  const line = new T.CatmullRomCurve3(path.map(([u, v]) => new T.Vector3(...torus(u, v, 0.014))))
  group.add(
    new T.Mesh(
      new T.TubeGeometry(line, path.length, 0.015, 8),
      new T.MeshBasicMaterial({ color: 0xffea7a, toneMapped: false }),
    ),
  )
  const origin = new T.Mesh(new T.SphereGeometry(0.046, 20, 12), new T.MeshBasicMaterial({ color: 0x25242c }))
  origin.position.copy(line.getPoint(0))
  group.add(origin)
  return (t: number) => line.getPoint(t)
}

export function buildSolid(id: number, p: Parameters) {
  const group = new T.Group()
  let track: ((t: number) => T.Vector3) | undefined
  if (id === 3) drawFilm(group, p)
  if (id === 4) track = drawKnot(group, p)
  if (id === 5) drawHarmonic(group, p)
  if (id === 9) track = drawGeodesic(group, p)
  const bead = new T.Mesh(
    new T.SphereGeometry(id === 4 ? p.thickness + 0.033 : 0.048, 28, 16),
    new T.MeshBasicMaterial({ color: 0xfffdeb, toneMapped: false }),
  )
  bead.visible = !!track
  group.add(bead)
  function animate(t: number) {
    if (track) bead.position.copy(track((t * 0.078 + 0.19) % 1))
  }
  function dispose() {
    group.traverse((mesh) => {
      if (mesh instanceof T.Mesh) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    })
  }
  return { group, animate, dispose }
}
