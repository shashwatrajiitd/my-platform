import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  QuadMesh,
  RenderTarget,
  Vector4,
  type WebGPURenderer,
} from 'three/webgpu'
import {
  abs,
  attribute,
  dot,
  exp,
  floor,
  fract,
  mix,
  normalLocal,
  positionGeometry,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import type { Station } from './contract'
import { random, smooth } from './form'

// Each stage has one tile in the simulation. Red holds height, green speed,
// blue the transported record density and alpha the visitor's recent input.
function waveField(renderer: WebGPURenderer, size: number) {
  const target = () => new RenderTarget(size * 2, size * 2, { type: HalfFloatType, depthBuffer: false })
  let front = target(),
    back = target()
  const field = texture(front.texture)
  const clock = uniform(0)
  const hand = uniform(new Vector4(0, 0, -1, 0))
  const start = uniform(1)
  const tile = floor(uv().mul(2))
  const index = tile.x.add(tile.y.mul(2))
  const p = fract(uv().mul(2)).mul(2).sub(1)
  const mask = smoothstep(0.94, 1, abs(p.x).max(abs(p.y))).oneMinus()
  const phase = clock.mul(2.6).add(index.mul(2.1))
  const step = 0.5 / size
  const dx = vec2(step, 0)
  const dy = vec2(0, step)
  const centre = field.sample(uv())
  const l = field.sample(uv().sub(dx)).r
  const r = field.sample(uv().add(dx)).r
  const t = field.sample(uv().sub(dy)).r
  const b = field.sample(uv().add(dy)).r
  const laplacian = l.add(r).add(t).add(b).sub(centre.r.mul(4))
  const offset = p.sub(hand.xy)
  const radius = dot(offset, offset)
  const force = exp(radius.mul(-23))
    .mul(hand.w)
    .mul(abs(index.sub(hand.z)).lessThan(0.25).select(1, 0))
  const inlet = p.sub(vec2(-0.68, sin(phase).mul(0.06)))
  const flow = exp(dot(inlet, inlet).mul(-54))
  const jet = flow.mul(sin(phase.mul(2.7))).mul(0.047)
  const impulse = force.mul(radius.mul(23).sub(1)).mul(0.5)
  // Damped wave equation at fixed dt. Courant number squared stays below 0.5.
  const speed = centre.g.add(laplacian.mul(0.37)).mul(0.958).add(jet).add(impulse).clamp(-1, 1)
  const height = centre.r.add(speed).mul(0.992).clamp(-1.4, 1.4)
  const eddy = vec2(p.y.negate(), p.x).mul(0.8).add(vec2(offset.y.negate(), offset.x).mul(force).mul(14))
  const current = eddy.sub(vec2(r.sub(l), b.sub(t)).mul(3))
  const transported = p.sub(current.mul(2 / size)).clamp(-0.98, 0.98)
  const carried = field.sample(tile.mul(0.5).add(transported.add(1).mul(0.25)))
  const impurity = carried.b.mul(0.993).add(flow.mul(0.3)).mul(force.mul(0.48).oneMinus())
  const wake = carried.a.mul(0.952).max(force)
  const seed = fract(sin(dot(uv(), vec2(215.2, 312.7))).mul(964.2))
  const material = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false })
  material.fragmentNode = mix(vec4(height, speed, impurity.min(1), wake), vec4(0, 0, seed, 0), start).mul(
    mask,
  )
  const pass = new QuadMesh(material)
  let elapsed = 0
  return {
    field,
    clock,
    stir(index: number, x: number, y: number) {
      hand.value.set(x * 2 - 1, y * 2 - 1, index, 1)
    },
    advance(dt: number, time: number) {
      clock.value = time
      elapsed = Math.min(3 / 60, elapsed + dt)
      if (!start.value && elapsed < 1 / 60) return
      const old = renderer.getRenderTarget()
      try {
        if (start.value) {
          renderer.setRenderTarget(front)
          renderer.clear()
          elapsed += 1 / 60
        }
        while (elapsed >= 1 / 60) {
          renderer.setRenderTarget(back)
          pass.render(renderer)
          const swap = front
          front = back
          back = swap
          field.value = front.texture
          start.value = 0
          hand.value.w *= 0.57
          elapsed -= 1 / 60
        }
      } finally {
        renderer.setRenderTarget(old)
      }
    },
    dispose() {
      front.dispose()
      back.dispose()
      material.dispose()
    },
  }
}

const colors = [0xb4b4be, 0xff9858, 0xbcdafa, 0xffca54]
const pitch = 1.93
const yaw = -0.24
const width = 1.4,
  height = 2.12

// Boxes are instanced in groups. Each box has a fixed record address, even
// when its displaced face is under the pointer. This avoids feeding screen
// coordinates back into the simulation as the camera moves.
function blocks() {
  const centers: number[] = [],
    sizes: number[] = [],
    tint: number[] = []
  const ink = new Color()
  return {
    add(x: number, y: number, z: number, w: number, h: number, d: number, color: number, brightness = 1) {
      centers.push(x, y, z)
      sizes.push(w, h, d)
      tint.push(...ink.setHex(color).multiplyScalar(brightness).toArray())
    },
    geometry() {
      const geo = new InstancedBufferGeometry()
      const cube = new BoxGeometry(1, 1, 1)
      geo.setIndex(cube.index)
      for (const name of ['position', 'normal', 'uv']) geo.setAttribute(name, cube.getAttribute(name))
      geo.setAttribute('recordCenter', new InstancedBufferAttribute(new Float32Array(centers), 3))
      geo.setAttribute('recordSize', new InstancedBufferAttribute(new Float32Array(sizes), 3))
      geo.setAttribute('recordInk', new InstancedBufferAttribute(new Float32Array(tint), 3))
      geo.instanceCount = centers.length / 3
      return geo
    },
  }
}

// One visual sample of the source, with two duplicate pairs and two partial
// dates. These marks illustrate the transformations and never set run totals.
const order = [0, 1, 1, 2, 3, 4, 5, 5, 6, 7]
const amount = [0.46, 0.7, 0.36, 0.44, 0.64, 0.26, 0.58, 0.83]
const yAt = (row: number, total: number) => 0.86 - (row * 1.72) / (total - 1)
const groupY = (row: number) => (1.5 - row) * (1.72 / 7) * 2

function sourceRows() {
  const rng = random(627)
  return order.map((id) => ({
    x: (rng() - 0.5) * 0.31,
    z: (rng() - 0.5) * 0.22,
    length: 0.76 + 0.42 * amount[id],
  }))
}
const source = sourceRows()

function records(layer: number) {
  const table = blocks()
  const color = colors[layer]
  const error = 0xff6742
  if (layer < 2) {
    const count = layer === 0 ? order.length : amount.length
    for (let row = 0; row < count; row++) {
      const id = layer === 0 ? order[row] : row
      const y = yAt(row, count)
      const { x, z, length } = layer === 0 ? source[row] : { x: 0, z: (row % 2) * 0.028, length: 1.17 }
      const duplicate = layer === 0 && (id === 1 || id === 5)
      const body = duplicate ? error : color
      // Body, primary key, date, and value are separate marks on a record.
      table.add(x, y, z, length, 0.145, 0.09, body, duplicate ? 0.31 : 0.16)
      const left = x - length / 2
      table.add(left + 0.076, y, z + 0.055, 0.062, 0.066, 0.017, body)
      table.add(left + 0.243, y, z + 0.055, 0.15, 0.033, 0.017, body, 0.79)
      const short = id === 2 || id === 6
      table.add(left + 0.465, y, z + 0.055, short ? 0.075 : 0.19, 0.033, 0.017, short ? error : body, 0.85)
      const value = (length - 0.69) * amount[id]
      table.add(x + length / 2 - 0.052 - value / 2, y, z + 0.055, value, 0.045, 0.017, body)
    }
  } else if (layer === 2) {
    // One regular schema. The two short date fields now line up with the rest.
    const widths = [0.156, 0.25, 0.308, 0.364]
    for (let row = 0; row < amount.length; row++) {
      const y = yAt(row, amount.length)
      let left = -0.603
      widths.forEach((w, j) => {
        const z = 0.028 * j
        table.add(left + w * 0.5, y, z, w, 0.177, 0.116, color, 0.21 + 0.07 * ((j + row) % 2))
        const mark = j === 0 ? 0.058 : (w - 0.055) * (j === 3 ? amount[row] : 0.83)
        table.add(left + 0.037 + mark * 0.5, y, z + 0.069, mark, j === 0 ? 0.061 : 0.032, 0.019, color, 0.94)
        left += w + 0.042
      })
    }
  } else {
    // Pair the same eight sales into four subtotals. A small gap preserves the
    // contribution of each record inside the stack.
    for (let group = 0; group < 4; group++) {
      const y = groupY(group)
      let x = -0.614
      for (let k = 0; k < 2; k++) {
        const w = amount[2 * group + k] * 0.856
        table.add(x + w / 2, y, 0.044, w, 0.282, 0.31, color, k === 0 ? 0.47 : 1)
        x += w + 0.02
      }
    }
    table.add(-0.659, 0, 0.048, 0.026, 1.94, 0.38, color, 0.6)
  }
  return table.geometry()
}

// A smooth merge, horizontal at both ends. The duplicate source rows share
// destinations. The normalized table then fans into the aggregate columns.
function paths(layer: number) {
  const lines: number[] = []
  const packets = blocks()
  // The tables are yawed about their own centers. Express the next table's
  // first column in this one's local coordinates so every row meets its line.
  const end = pitch * Math.cos(yaw) - (layer === 2 ? 0.654 : 0.57)
  const n = layer === 0 ? order.length : amount.length
  for (let row = 0; row < n; row++) {
    const from = yAt(row, n)
    const to = layer === 0 ? yAt(order[row], 8) : layer === 1 ? from : groupY(Math.floor(row / 2))
    const start = layer === 0 ? source[row].x + source[row].length / 2 - 0.018 : 0.56
    const a = layer === 0 ? source[row].z : layer === 1 ? (row % 2) * 0.028 : 0.084
    const b = pitch * Math.sin(yaw)
    const sample = (t: number) => {
      const u = smooth(t)
      return [start + (end - start) * t, from + (to - from) * u, a + (b - a) * u]
    }
    for (let j = 0; j < 18; j++) lines.push(...sample(j / 18), ...sample((j + 1) / 18))
    // The packet instance stores endpoint heights and a stable time offset.
    packets.add(from, to, (row * 0.382) % 1, a, b, end - start, colors[layer + 1])
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(lines, 3))
  return { geo, packets: packets.geometry(), end }
}

export function foundry(renderer: WebGPURenderer, light: boolean): Station {
  const group = new Group()
  const fluid = waveField(renderer, light ? 48 : 80)
  const { field, clock } = fluid
  const hit = new PlaneGeometry(width, height, light ? 14 : 26, light ? 21 : 40)
  const stages = colors.map((hex, i) => {
    const stage = new Group()
    stage.position.set((i - 1.5) * pitch, 0.06, 0)
    group.add(stage)
    const label = new Group(),
      detail = new Group()
    label.position.y = 1.4
    detail.position.y = -1.37
    label.name = 'label-' + i
    detail.name = 'detail-' + i
    stage.add(label, detail)

    const energy = uniform(1),
      active = uniform(0),
      cursor = uniform(0)
    const tint = uniform(new Color(hex))
    const origin = vec2(i % 2, Math.floor(i / 2))
    const local = vec2(uv().x, uv().y.oneMinus())
    const state = field.sample(local.add(origin).mul(0.5))
    const plane = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
    plane.positionNode = positionGeometry.add(vec3(0, 0, state.r.mul(0.12)))
    const edge = local.mul(2).sub(1).abs()
    const fade = smoothstep(0.8, 1, edge.x.max(edge.y)).oneMinus()
    plane.colorNode = tint.mul(0.52).add(state.a.mul(0.44))
    plane.opacityNode = state.a.mul(0.54).add(abs(state.r).mul(0.25)).add(active.mul(0.06)).mul(fade)
    const surface = new Mesh(hit, plane)
    surface.name = 'basin-' + i
    surface.position.z = -0.23
    stage.add(surface)

    const material = new MeshBasicNodeMaterial()
    const center = attribute('recordCenter', 'vec3')
    const size = attribute('recordSize', 'vec3')
    const shade = attribute('recordInk', 'vec3')
    // Keep every field fixed to its record as a wave lifts the underlying row.
    const recordUV = vec2(i < 3 ? 0 : center.x.div(width), center.y.div(-height)).add(0.5)
    const sample = field.sample(recordUV.add(origin).mul(0.5))
    const d = sample.r.mul(0.22).add(sample.a.mul(0.13))
    const wave = sin(clock.mul(1.76).add(center.y.mul(5))).mul(i === 0 ? 0.055 : 0.014)
    const lift = vec3(0, sample.r.mul(0.025), wave.add(d))
    const scan = exp(center.y.sub(cursor).pow2().mul(-30)).mul(active)
    const side = normalLocal.z.max(0).mul(0.63).add(normalLocal.y.max(0).mul(0.33)).add(0.31)
    material.positionNode = positionGeometry.mul(size).add(center).add(lift)
    material.colorNode = shade
      .mul(side)
      .mul(energy.add(scan.mul(0.5)))
      .add(tint.mul(sample.a).mul(0.76))
    const rows = new Mesh(records(i), material)
    rows.frustumCulled = false
    stage.add(rows)
    return { stage, energy, active, cursor }
  })

  const links = stages.slice(0, 3).map(({ stage }, i) => {
    const { geo, packets, end } = paths(i)
    const line = new LineBasicMaterial({
      color: colors[i + 1],
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    })
    stage.add(new LineSegments(geo, line))
    const material = new MeshBasicNodeMaterial()
    const route = attribute('recordCenter', 'vec3'),
      z = attribute('recordSize', 'vec3')
    const t = fract(clock.mul(0.52).add(route.z))
    const u = smoothstep(0, 1, t)
    const position = vec3(t.sub(1).mul(z.z).add(end), mix(route.x, route.y, u), mix(z.x, z.y, u))
    const entering = sin(t.mul(Math.PI))
    material.positionNode = position.add(positionGeometry.mul(vec3(0.092, 0.026, 0.025)).mul(entering))
    material.colorNode = attribute('recordInk', 'vec3').add(0.27)
    const signal = new Mesh(packets, material)
    signal.frustumCulled = false
    stage.add(signal)
    return { line, signal }
  })

  return {
    group,
    stir: fluid.stir,
    update({ dt, time, compact, layer, level, live, p }) {
      group.scale.setScalar(compact ? 0.88 : 0.95)
      fluid.advance(dt, time)
      const current = Math.max(1, layer)
      const building = live?.events.some(
        (e) => e.chapter === 6 && e.layer === current && e.kind === 'started',
      )
      const emphasis = building ? 1 : 0.55
      stages.forEach(({ stage, energy, active, cursor }, i) => {
        stage.rotation.set(0.02 + 0.03 * Math.sin(time * 0.38 + p), yaw, 0)
        active.value = i === current ? emphasis + level * 0.23 : 0
        energy.value = i > current ? 0.24 : i === current ? 1.12 : 0.74
        cursor.value = 1.02 - 2.04 * ((time * 0.33 + i * 0.28) % 1)
      })
      links.forEach(({ line, signal }, i) => {
        line.opacity = i === current - 1 ? 0.58 : i < current ? 0.35 : 0.15
        signal.visible = i < current
      })
    },
    dispose: fluid.dispose,
  }
}
