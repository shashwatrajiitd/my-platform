import * as T from 'three/webgpu'
import {
  attribute,
  float,
  mix,
  positionLocal,
  sin,
  uniform,
  vec3,
  uv,
  exp,
  dot,
  materialOpacity,
} from 'three/tsl'

export function random(seed: number) {
  let n = seed
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
export const smooth = (v: number, a = 0, b = 1) => T.MathUtils.smoothstep(v, a, b)
export const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
export function canvasTexture(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return { ctx: c.getContext('2d')!, tex }
}
export function bloom(color: number, size: number, opacity = 0.75) {
  // A material map here would let r180 clone a sampler whose original
  // texture was released with the preceding station. Compute the glow in place.
  const material = new T.SpriteNodeMaterial({
    color,
    opacity,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  })
  const v = uv().sub(0.5)
  const r = dot(v, v)
  material.opacityNode = exp(r.mul(-46))
    .mul(0.52)
    .add(exp(r.mul(-740)).mul(0.74))
    .add(exp(r.mul(-19)).mul(0.12))
    .mul(materialOpacity)
  const sprite = new T.Sprite(material)
  sprite.scale.setScalar(size)
  return sprite
}
export function stroke(points: T.Vector3[], color: number, opacity = 1) {
  return new T.Line(
    new T.BufferGeometry().setFromPoints(points),
    new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  )
}
export function arc(path: (u: number) => T.Vector3, n = 96) {
  return Array.from({ length: n + 1 }, (_, i) => path(i / n))
}

// Two positions per particle. Interpolate, shimmer and scatter on the GPU on
// both backends. Small triangles remain visible even with WebGPU's 1px points.
export function dust(n: number, sample: (i: number) => [T.Vector3, T.Vector3, number, number]) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -0.6, 0, 1, -0.6, 0, 0, 1.12, 0], 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
  const from = [],
    to = [],
    ink = [],
    size = []
  for (let i = 0; i < n; i++) {
    const [a, b, c, r] = sample(i)
    from.push(...a.toArray())
    to.push(...b.toArray())
    ink.push(...new T.Color(c).toArray())
    size.push(r)
  }
  for (const [name, arr, d] of [
    ['originA', from, 3],
    ['originB', to, 3],
    ['tintStar', ink, 3],
    ['grain', size, 1],
  ] as const) {
    geo.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(arr), d))
  }
  geo.instanceCount = n
  const mat = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  })
  mat.forceSinglePass = true
  const phase = uniform(0),
    clock = uniform(0),
    swirl = uniform(0.018)
  const a = attribute('originA', 'vec3'),
    b = attribute('originB', 'vec3')
  const frequency = clock.add(a.x.mul(4)).add(b.z.mul(6))
  const twinkle = sin(frequency).mul(0.32).add(0.93)
  const offset = vec3(sin(frequency), sin(frequency.mul(0.7)), float(0)).mul(swirl)
  mat.positionNode = mix(a, b, phase)
    .add(positionLocal.mul(attribute('grain', 'float')).mul(twinkle))
    .add(offset)
  mat.colorNode = attribute('tintStar', 'vec3').mul(twinkle)
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  return { mesh, phase, clock, swirl }
}

export function release(group: T.Object3D) {
  const resources = new Set<T.Material | T.Texture | T.BufferGeometry>()
  group.traverse((obj) => {
    const mesh = obj as T.Mesh
    if (mesh.geometry && !(obj as T.Sprite).isSprite) resources.add(mesh.geometry)
    if (mesh.material)
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        resources.add(m)
        for (const v of Object.values(m)) if (v instanceof T.Texture) resources.add(v)
      }
  })
  for (const r of resources) r.dispose()
  group.removeFromParent()
}
