import * as T from 'three/webgpu'
import {
  abs,
  attribute,
  dot,
  exp,
  float,
  fract,
  fwidth,
  mix,
  positionGeometry,
  positionWorld,
  screenUV,
  sin,
  smoothstep,
  uniform,
  uv,
  vec3,
} from 'three/tsl'
import type { Frame } from './contract'
import { random, smooth, V } from './form'

// Original assets. tools/walkthrough/hall.py sweeps and bakes the Blender rib.
// The deck, its recessed light strips and the night sky are procedural.
async function vault(light: boolean, signal: AbortSignal) {
  const response = await fetch('/walkthrough/hall.rib', { signal })
  if (!response.ok || !response.body) throw new Error('Hall unavailable')
  const raw = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  signal.throwIfAborted()
  const head = new DataView(raw),
    n = head.getUint32(4, true),
    size = head.getUint32(8, true)
  if (head.getUint32(0) !== 0x484c4c31 || n > 65535 || 12 + n * 8 + size * 2 !== raw.byteLength)
    throw new Error('Invalid hall rib')
  const vertices = new Float32Array(n * 3),
    paint = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    for (let axis = 0; axis < 3; axis++)
      vertices[i * 3 + axis] = head.getInt16(12 + (axis * n + i) * 2, true) / 4096
    const gray = head.getUint8(12 + n * 6 + i) / 255
    paint[i * 2] = new T.Color(gray, gray, gray).convertSRGBToLinear().r
    paint[i * 2 + 1] = head.getUint8(12 + n * 7 + i) / 255
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(vertices, 3))
  geo.setAttribute('lighting', new T.BufferAttribute(paint, 2))
  geo.setIndex(new T.BufferAttribute(new Uint16Array(raw, 12 + n * 8, size), 1))
  geo.computeVertexNormals()
  const offsets = []
  for (let row = light ? 1 : 2; row >= 0; row--) {
    for (let col = -1; col <= 1; col++) offsets.push(10 * col, 0, -4.15 - 4.65 * row)
  }
  geo.setAttribute('bay', new T.InstancedBufferAttribute(new Float32Array(offsets), 3))
  geo.instanceCount = offsets.length / 3
  return geo
}

// One graph per bay. Extra nodes and their incident links share an event index.
function memories(light: boolean) {
  const rng = random(458),
    ends: number[] = [],
    ranks: number[] = [],
    stars: number[] = [],
    data: number[] = []
  const points = Array.from({ length: light ? 13 : 20 }, (_, i) =>
    V(-5 + (10 * i) / (light ? 13 : 20), 2.48 + rng() * 1.52, -3.1 - rng() * 1.7),
  )
  const base = points.length
  for (let i = 0; i < 12; i++) points.push(V((rng() - 0.5) * 7, 2.45 + rng() * 1.24, -3.25 - rng()))
  for (let k = -1; k <= 1; k++) {
    points.forEach((pt, i) => {
      const a = pt.clone()
      a.x += 10 * k
      const rank = Math.max(0, i + 1 - base)
      stars.push(...a.toArray())
      data.push(rank, rank ? 0.225 : 0.08 + (0.1 * ((i * 13) % 19)) / 19)
      const link = (b: T.Vector3) => {
        ends.push(...a.toArray(), b.x + 10 * k, b.y, b.z)
        ranks.push(rank, rank)
      }
      if (i < base) {
        link(i === base - 1 ? points[0].clone().add(V(10, 0, 0)) : points[i + 1])
        if (i % 3 === 0 && i + 2 < base) link(points[i + 2])
      } else {
        const near = points.slice(0, base).sort((a, b) => a.distanceToSquared(pt) - b.distanceToSquared(pt))
        link(near[0])
        link(near[1])
      }
    })
  }
  const links = new T.BufferGeometry()
  links.setAttribute('position', new T.Float32BufferAttribute(ends, 3))
  links.setAttribute('arrival', new T.Float32BufferAttribute(ranks, 1))
  const geo = new T.InstancedBufferGeometry()
  const plane = new T.PlaneGeometry(2, 2)
  geo.setIndex(plane.index)
  for (const key of ['position', 'normal', 'uv']) geo.setAttribute(key, plane.getAttribute(key))
  geo.setAttribute('source', new T.InstancedBufferAttribute(new Float32Array(stars), 3))
  geo.setAttribute('story', new T.InstancedBufferAttribute(new Float32Array(data), 2))
  geo.instanceCount = stars.length / 3
  return { geo, links }
}

export function hall(light: boolean) {
  const group = new T.Group(),
    abort = new AbortController()
  const room = new T.Group(),
    sky = new T.Group()
  group.add(room, sky)
  const compact = uniform(0),
    clock = uniform(0),
    activity = uniform(0),
    night = uniform(0)
  const level = uniform(0),
    skyLevel = uniform(0),
    learned = uniform(0),
    centre = uniform(0)
  // Fade at the edge of the copy and before the repeated bays leave the view.
  const panel = mix(
    smoothstep(0.29, 0.49, screenUV.x),
    smoothstep(0.44, 0.56, screenUV.y).oneMinus(),
    compact,
  )
  const edge = smoothstep(6.3, 9.55, abs(positionWorld.x.sub(centre))).oneMinus()
  const mask = panel.mul(edge).mul(smoothstep(0.05, 0.16, screenUV.y))
  const warmth = mix(vec3(1, 0.29, 0.072), vec3(0.23, 0.32, 1), night)
  const lamp = activity.mul(0.58).add(0.42).mul(night.mul(-0.49).add(1))
  const visible = mask.mul(level)
  const opts = { transparent: true, depthWrite: false }

  const steel = new T.MeshBasicNodeMaterial({ ...opts, side: T.DoubleSide })
  steel.forceSinglePass = true
  const baked = attribute('lighting', 'vec2')
  const haze = smoothstep(3, 16, positionWorld.z.negate()).mul(-0.83).add(1)
  const reflected = vec3(1, 0.86, 0.82).mul(baked.x)
  const strip = warmth.mul(baked.y.mul(0.135)).mul(lamp)
  steel.colorNode = reflected.add(strip)
  steel.opacityNode = visible.mul(haze).mul(0.59)
  void vault(light, abort.signal)
    .then((geo) => {
      steel.positionNode = positionGeometry.add(attribute('bay', 'vec3'))
      const arches = new T.Mesh(geo, steel)
      arches.frustumCulled = false
      arches.renderOrder = -12
      room.add(arches)
    })
    .catch(() => {
      steel.dispose()
    })

  // Screen-space antialiasing keeps the strips continuous at the far end.
  const deck = new T.MeshBasicNodeMaterial(opts)
  const X = abs(fract(positionWorld.x.mul(0.1).add(0.5)).sub(0.5)).mul(10)
  const depth = positionWorld.z.negate()
  const d = abs(X.sub(3.32)),
    aa = fwidth(X).max(0.009)
  const led = smoothstep(float(0.009).sub(aa), float(0.009).add(aa), d).oneMinus()
  const seam = exp(abs(X.sub(3.58)).div(aa).negate()).mul(0.06)
  const scatter = exp(d.mul(-4.8)).mul(0.055)
  const pulse = sin(depth.mul(0.75).sub(clock.mul(1.8)))
    .mul(activity)
    .mul(0.28)
    .add(0.72)
  const glow = led.mul(0.53).add(seam).add(scatter).mul(lamp).mul(pulse)
  deck.colorNode = vec3(0.0015, 0.0013, 0.0019).add(warmth.mul(glow))
  const power = glow.mul(3).add(0.4).min(0.75)
  deck.opacityNode = visible
    .mul(power)
    .mul(smoothstep(-3, 0.5, depth))
    .mul(smoothstep(3, 14.8, depth).oneMinus())
  const floor = new T.Mesh(new T.PlaneGeometry(22, 18), deck)
  floor.rotation.x = -Math.PI * 0.5
  floor.position.set(0, -2.55, -6)
  floor.renderOrder = -11
  room.add(floor)

  const { geo, links } = memories(light)
  const network = new T.LineBasicNodeMaterial(opts)
  const node = attribute('arrival', 'float')
  const starTint = mix(vec3(1, 0.51, 0.24), vec3(0.48, 0.59, 1), night)
  network.colorNode = starTint
  network.opacityNode = mask.mul(skyLevel).mul(0.126).mul(learned.add(1).sub(node).clamp())
  const web = new T.LineSegments(links, network)
  web.renderOrder = -10
  const dots = new T.MeshBasicNodeMaterial({ ...opts, blending: T.AdditiveBlending })
  const source = attribute('source', 'vec3'),
    story = attribute('story', 'vec2')
  const alpha = learned.add(1).sub(story.x).clamp()
  const shimmer = sin(clock.mul(0.65).add(source.x.mul(7.4)))
    .mul(0.15)
    .add(0.85)
  dots.positionNode = source.add(positionGeometry.mul(story.y))
  const radial = uv().sub(0.5)
  const r = dot(radial, radial)
  dots.colorNode = mix(vec3(0.93, 0.84, 0.72), starTint, story.x.min(1))
  const halo = exp(r.mul(-37))
    .mul(0.28)
    .add(exp(r.mul(-860)).mul(1.12))
  dots.opacityNode = mask.mul(skyLevel).mul(alpha).mul(shimmer).mul(halo)
  const sparks = new T.Mesh(geo, dots)
  sparks.frustumCulled = false
  sparks.renderOrder = -9
  sky.add(web, sparks)

  return {
    group,
    dispose() {
      abort.abort()
    },
    update(x: number, chapter: number, frame: Frame) {
      const { live, p, time, dt } = frame
      group.position.x = x
      centre.value = x
      compact.value = frame.compact ? 1 : 0
      const bay = Math.round(x / 10) * 10 - x
      room.children.forEach((o) => {
        if (o !== floor) o.position.x = bay
      })
      sky.position.x = bay
      night.value = chapter === 10 ? 1 - smooth(p, 0.79, 1) : chapter === 9 ? smooth(p, 0.79, 1) : 0
      level.value = smooth(x, 21, 30) * (chapter === 12 ? 0 : chapter === 11 ? 1 - smooth(p, 0.79, 1) : 1)
      skyLevel.value = smooth(x, 12, 20) * (chapter === 3 ? 0.6 : 1)
      sky.visible = skyLevel.value > 0
      room.visible = level.value > 0
      if (!sky.visible) return
      let count = 0,
        busy = 0
      for (const event of live?.events ?? []) {
        if (event.kind === 'started') busy++
        if (event.kind === 'done') busy--
        if (['answered', 'learned', 'approved', 'rejected'].includes(event.kind)) count++
      }
      const waiting = live?.waiting
      clock.value = time
      learned.value = count < learned.value ? count : T.MathUtils.damp(learned.value, count, 6, dt)
      activity.value = waiting
        ? 0
        : T.MathUtils.damp(activity.value, Math.min(1, busy * 0.46 + frame.level * 0.64), 5, dt)
    },
  }
}
