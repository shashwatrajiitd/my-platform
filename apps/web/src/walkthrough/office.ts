import {
  Color,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  Vector3,
  type BufferAttribute,
  type WebGPURenderer,
} from 'three/webgpu'
import {
  attribute,
  cameraProjectionMatrix,
  dot,
  exp,
  float,
  modelViewMatrix,
  positionGeometry,
  sqrt,
  uv,
  vec2,
  vec4,
} from 'three/tsl'
import type { Station } from './contract'
import { arc, bloom, dust, random, smooth, stroke, V } from './form'

const stride = 13
const bins = 8192

// AGS1 is a column-major, quantized set of flattened surface Gaussians.
// Normal and tangent-plane variance fully describe each circular surfel.
async function loadRoom(light: boolean, signal: AbortSignal) {
  const response = await fetch(light ? '/walkthrough/office-light.gs' : '/walkthrough/office.gs', { signal })
  if (!response.ok || !response.body) throw new Error('Office unavailable')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const buffer = await new Response(stream).arrayBuffer()
  const raw = new Uint8Array(buffer, 4)
  const count = raw.length / stride
  if (new DataView(buffer).getUint32(0) !== 0x41475331 || !Number.isInteger(count) || !count) {
    throw new Error('Unexpected office encoding')
  }
  signal.throwIfAborted()
  const center = new Float32Array(count * 4)
  const normal = new Float32Array(count * 3)
  const tint = new Float32Array(count * 3)
  const c = new Color()
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 3; j++) {
      const lo = i + count * j * 2
      center[4 * i + j] = (((raw[lo] | (raw[lo + count] << 8)) << 16) >> 16) / 4096
      normal[3 * i + j] = ((raw[i + count * (6 + j)] << 24) >> 24) / 127
    }
    center[4 * i + 3] = raw[i + count * 9] / 3072
    c.setRGB(raw[i + count * 10] / 255, raw[i + count * 11] / 255, raw[i + count * 12] / 255)
      .convertSRGBToLinear()
      .toArray(tint, i * 3)
  }
  return { center, normal, tint, count }
}

function cloud(data: Awaited<ReturnType<typeof loadRoom>>) {
  const { center, normal, tint, count } = data
  const geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geometry.setAttribute('normal', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
  geometry.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.instanceCount = count
  function field(name: string, width: number) {
    const attr = new InstancedBufferAttribute(new Float32Array(width * count), width)
    geometry.setAttribute(name, attr.setUsage(DynamicDrawUsage))
    return attr
  }
  const positions = field('gsCenter', 4)
  const normals = field('gsNormal', 3)
  const colors = field('gsColor', 3)

  // Project the covariance I - 0.95 nnᵀ through the perspective Jacobian.
  // Its 2×2 Cholesky factor maps a square to the projected Gaussian footprint.
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  const centerRadius = attribute('gsCenter', 'vec4')
  const at = modelViewMatrix.mul(vec4(centerRadius.xyz, 1))
  const n = modelViewMatrix.mul(vec4(attribute('gsNormal', 'vec3'), 0)).xyz.normalize()
  const slope = at.xy.div(at.z)
  const d = n.xy.sub(slope.mul(n.z))
  const diagonal = slope.mul(slope).add(1).sub(d.mul(d).mul(0.95))
  const xy = slope.x.mul(slope.y).sub(d.x.mul(d.y).mul(0.95))
  const xx = sqrt(diagonal.x.max(0.001))
  const yx = xy.div(xx)
  const yy = sqrt(diagonal.y.sub(yx.mul(yx)).max(0.001))
  const quad = positionGeometry.xy
  const size = modelViewMatrix[0].xyz.length().mul(centerRadius.w).mul(2.65)
  const offset = vec2(xx.mul(quad.x), yx.mul(quad.x).add(yy.mul(quad.y))).mul(size)
  material.vertexNode = cameraProjectionMatrix.mul(vec4(at.xy.add(offset), at.z, float(1)))
  material.colorNode = attribute('gsColor', 'vec3')
  const delta = uv().sub(0.5).mul(5.3)
  material.opacityNode = exp(dot(delta, delta).mul(-0.5)).mul(0.95)
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.name = 'Atlas office splats'

  // Stable far-to-near counting sort. Translation never changes depth order.
  // Reuse all scratch buffers and leave the GPU untouched on stationary frames.
  const matrix = new Matrix4(),
    previous = new Vector3(),
    direction = new Vector3()
  const offsets = new Uint32Array(bins),
    key = new Uint16Array(count)
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    const e = matrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld).elements
    direction.set(e[2], e[6], e[10]).normalize()
    if (previous.dot(direction) > 0.9999875) return
    previous.copy(direction)
    const { x, y, z } = direction
    offsets.fill(0)
    for (let i = 0; i < count; i++) {
      const j = 4 * i
      const depth = center[j] * x + center[j + 1] * y + center[j + 2] * z
      const bin = Math.max(0, Math.min(bins - 1, ((depth + 4) * 1024) | 0))
      offsets[bin]++
      key[i] = bin
    }
    let sum = 0
    for (let i = 0; i < bins; i++) {
      const length = offsets[i]
      offsets[i] = sum
      sum += length
    }
    for (let i = 0; i < count; i++) {
      const slot = offsets[key[i]]++
      const j = 4 * i,
        k = 3 * i
      positions.setXYZW(slot, center[j], center[j + 1], center[j + 2], center[j + 3])
      normals.setXYZ(slot, normal[k], normal[k + 1], normal[k + 2])
      colors.setXYZ(slot, tint[k], tint[k + 1], tint[k + 2])
    }
    positions.needsUpdate = normals.needsUpdate = colors.needsUpdate = true
  }
  return mesh
}

export function office(_renderer: WebGPURenderer, light: boolean): Station {
  const group = new Group(),
    room = new Group()
  room.name = 'Atlas office'
  group.add(room)
  const abort = new AbortController()
  let splats: ReturnType<typeof cloud> | undefined
  void loadRoom(light, abort.signal)
    .then((data) => {
      if (abort.signal.aborted) return
      splats = cloud(data)
      room.add(splats)
      room.userData.splats = data.count
    })
    .catch((error) => {
      if (!abort.signal.aborted) {
        room.userData.failed = true
        console.warn('Atlas office could not load', error)
      }
    })

  const sources = [V(-1, -0.32, 0.82), V(0, 0.14, 0.7), V(0.67, 0.28, -0.61), V(2.12, 0.46, -0.48)]
  const palette = [0xffab58, 0xff6731, 0xffdaa0, 0xb2eedb]
  const emitters = sources.map((position, i) => {
    const glow = bloom(palette[i], 0.64)
    glow.position.copy(position)
    room.add(glow)
    return glow
  })
  const rng = random(839)
  const motes = dust(light ? 440 : 1250, (i) => {
    const source = i % sources.length
    const a = sources[source].clone().add(V((rng() - 0.5) * 0.31, (rng() - 0.5) * 0.22, (rng() - 0.5) * 0.08))
    const b = V(a.x * 0.64 + (rng() - 0.5) * 1.86, 0.9 + rng() * 1.39, 0.12 + rng() * 0.49)
    return [a, b, palette[source], 0.005 + rng() * 0.012]
  })
  room.add(motes.mesh)
  const line = stroke(
    arc((u) => V((u - 0.5) * 0.94, 0.17, 0.78), 56),
    0xffb265,
  )
  const samples = line.geometry.getAttribute('position') as BufferAttribute
  samples.setUsage(DynamicDrawUsage)
  line.frustumCulled = false
  room.add(line)
  return {
    group,
    update({ p, time, level }) {
      const phase = smooth(p, 0.12, 0.98)
      room.rotation.set(0.25, 0.08 + 0.42 * smooth(p), 0)
      room.position.y = 0.16
      room.scale.setScalar(0.93)
      if (splats) splats.material.opacity = 1 - smooth(p, 0.81, 1) * 0.92
      motes.phase.value = phase
      motes.clock.value = time * 1.78
      motes.swirl.value = 0.037 + 0.09 * phase
      motes.mesh.material.opacity = smooth(p, 0.05, 0.38)
      emitters.forEach((glow, i) => {
        glow.material.opacity = (0.63 + 0.25 * Math.sin(time * 3 + i) + level * 0.21) * (1 - phase)
      })
      const strength = 0.024 + Math.min(0.12, level * 0.18)
      for (let i = 0; i < samples.count; i++) {
        const u = i / (samples.count - 1)
        const wave = Math.sin(65 * u - time * 8) * Math.cos(13 * u + time * 2) * Math.sin(u * Math.PI)
        samples.setY(i, 0.19 + wave * strength)
      }
      samples.needsUpdate = true
      line.material.opacity = 0.85 * (1 - phase)
    },
    dispose() {
      abort.abort()
    },
  }
}
