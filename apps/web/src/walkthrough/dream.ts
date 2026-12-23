import * as T from 'three/webgpu'
import { attribute, exp, fract, mix, positionLocal, sin, uniform, uv, vec3 } from 'three/tsl'
import { V, arc, bloom, dust, random, smooth, stroke } from './form'
import type { Factory } from './contract'

const amber = 0xffb453,
  ice = 0xabbeff,
  mint = 0x66ffbf,
  coral = 0xff6248
const tau = Math.PI * 2
const solid = (color: number) => new T.MeshBasicMaterial({ color })
const slate = 0x36354b,
  ivory = 0xf4ebe0

function rect(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  color: number,
  r = 0.017,
) {
  const u = w / 2,
    v = h / 2,
    b = Math.min(u, v, r)
  const border = new T.Shape()
  border.moveTo(-u + b, v)
  border.lineTo(u - b, v).quadraticCurveTo(u, v, u, v - b)
  border.lineTo(u, -v + b).quadraticCurveTo(u, -v, u - b, -v)
  border.lineTo(-u + b, -v).quadraticCurveTo(-u, -v, -u, -v + b)
  border.lineTo(-u, v - b).quadraticCurveTo(-u, v, -u + b, v)
  const panel = new T.Mesh(new T.ShapeGeometry(border, 5), solid(color))
  panel.position.set(x, y, z)
  parent.add(panel)
  return panel
}

function wire(parent: T.Group, points: number[][], radius: number, color: number) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y]) => V(x, y, 0.13)))
  const line = new T.Mesh(new T.TubeGeometry(curve, 48, radius, 9, false), solid(color))
  parent.add(line)
  return line
}

function comparison() {
  const group = new T.Group()
  for (let row = 0; row < 2; row++) {
    const y = 0.184 - row * 0.383
    for (let i = 0; i < 6; i++) {
      const x = -0.658 + i * 0.261
      if (row === 1 && i === 5) continue
      rect(group, x, y, 0.04, 0.193, 0.281, row === 0 ? 0xb1c8ff : 0xf4e5d4)
      rect(group, x - 0.031, y + 0.064, 0.052, 0.092, 0.018, slate)
      rect(group, x - 0.012, y + 0.012, 0.052, 0.127, 0.018, slate)
    }
  }
  const gap = rect(group, 0.647, -0.199, 0.06, 0.205, 0.292, coral)
  rect(group, 0.647, -0.199, 0.07, 0.153, 0.237, 0x261e28)
  const fill = rect(group, 0.647, -0.199, 0.075, 0.205, 0.292, mint)
  const match = rect(group, 0.647, 0.184, 0.06, 0.193, 0.281, mint)
  const alert = rect(group, 0.647, -0.165, 0.09, 0.038, 0.114, coral)
  const dot = rect(group, 0.647, -0.265, 0.09, 0.038, 0.038, coral)
  return {
    group,
    update(yes: number, time: number) {
      gap.material.color.setHex(yes > 0.5 ? mint : coral)
      fill.visible = match.visible = yes > 0.45
      alert.visible = dot.visible = !fill.visible
      const pulse = 1 + 0.086 * Math.sin(time * 4)
      gap.scale.set(pulse, pulse, 1)
    },
  }
}

function attachment() {
  const group = new T.Group()
  const file = new T.Group()
  group.add(file)
  rect(file, 0, 0, 0.02, 0.67, 0.78, 0xa8adcb, 0.045)
  rect(file, 0.038, 0.046, 0.03, 0.67, 0.78, ivory, 0.045)
  for (const [i, w] of [0.27, 0.455, 0.44, 0.31].entries()) {
    rect(file, w / 2 - 0.196, 0.249 - i * 0.118, 0.04, w, 0.042, slate)
  }
  const clip = new T.Group()
  group.add(clip)
  wire(
    clip,
    [
      [-0.17, 0.261],
      [-0.17, -0.213],
      [-0.14, -0.344],
      [0, -0.407],
      [0.139, -0.341],
      [0.174, -0.238],
      [0.174, 0.206],
      [0.152, 0.322],
      [0.056, 0.366],
      [-0.04, 0.339],
      [-0.071, 0.247],
      [-0.071, -0.162],
      [-0.045, -0.225],
      [0.01, -0.234],
      [0.061, -0.184],
      [0.061, 0.199],
    ],
    0.034,
    amber,
  )
  clip.rotation.z = -0.43
  return {
    group,
    update(yes: number, time: number) {
      file.position.x = -0.285 + yes * 0.137
      clip.position.x = 0.433 - 0.237 * yes
      clip.position.y = 0.019 * Math.sin(time * 2) + yes * 0.126
      clip.rotation.z = -0.43 + 0.33 * yes
    },
  }
}

function question() {
  const group = new T.Group()
  const bubble = new T.Group(),
    reply = new T.Group()
  group.add(bubble, reply)
  rect(bubble, -0.207, 0.099, 0.03, 0.989, 0.674, ivory, 0.108)
  const tail = new T.Mesh(
    new T.ShapeGeometry(
      new T.Shape([new T.Vector2(-0.538, -0.16), new T.Vector2(-0.54, -0.386), new T.Vector2(-0.275, -0.16)]),
    ),
    solid(ivory),
  )
  tail.position.z = 0.03
  bubble.add(tail)
  wire(
    bubble,
    [
      [-0.337, 0.216],
      [-0.284, 0.299],
      [-0.169, 0.311],
      [-0.098, 0.247],
      [-0.114, 0.172],
      [-0.196, 0.109],
      [-0.21, 0.055],
    ],
    0.034,
    slate,
  )
  rect(bubble, -0.21, -0.045, 0.137, 0.081, 0.081, slate, 0.045)
  const answer = rect(reply, 0.404, -0.158, 0.08, 0.737, 0.411, ice, 0.083)
  for (let j = 0; j < 3; j++) rect(reply, 0.271 + j * 0.136, -0.159, 0.09, 0.072, 0.072, slate, 0.036)
  return {
    group,
    update(yes: number, time: number) {
      answer.material.color.setHex(yes > 0.5 ? mint : ice)
      reply.position.y = 0.019 * Math.sin(time * 2) + yes * 0.059
    },
  }
}

function panel(content: T.Group) {
  const group = new T.Group()
  const rim = rect(group, 0, 0, -0.023, 1.862, 1.612, slate, 0.105)
  const surface = rect(group, 0, 0, -0.016, 1.807, 1.557, 0x151622, 0.082)
  rect(group, 0, 0.433, -0.01, 1.795, 0.013, slate)
  const index = rect(group, -0.692, 0.61, -0.005, 0.186, 0.067, amber, 0.033)
  rect(group, -0.303, 0.61, -0.005, 0.459, 0.041, 0x73768e)
  rect(group, 0.572, 0.61, -0.005, 0.345, 0.041, 0x73768e)
  content.position.y = -0.158
  group.add(content)
  return {
    group,
    update(accent: number, active: boolean) {
      index.material.color.setHex(accent)
      rim.material.color.setHex(accent)
      surface.material.color.setHex(active ? 0x292432 : 0x151622)
    },
  }
}

// Fast grains travel along a changing arc entirely on the GPU. An accepted
// memory returns overhead. A rejected suggestion scatters outside the graph.
function trail(count: number, rng: () => number) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -0.6, 0, 1, -0.6, 0, 0, 1.4, 0], 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
  const seeds = Float32Array.from({ length: 4 * count }, rng)
  geo.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
  geo.instanceCount = count
  const start = uniform(V(0, 0, 0)),
    end = uniform(V(0, 0, 0)),
    bow = uniform(V(0, 0, 0))
  const time = uniform(0),
    strength = uniform(0),
    color = uniform(new T.Color(ice))
  const seed = attribute('seed', 'vec4')
  const phase = fract(seed.x.add(time.mul(seed.z.mul(0.42).add(0.71))))
  const arcHeight = sin(phase.mul(Math.PI))
  const radius = arcHeight.mul(0.19).add(0.04)
  const jitter = seed.yzw.sub(0.5).mul(radius)
  const path = mix(start, end, phase).add(bow.mul(arcHeight)).add(jitter)
  const grain = seed.w.pow(3).mul(0.018).add(0.005)
  const mat = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  })
  mat.forceSinglePass = true
  mat.positionNode = path.add(positionLocal.mul(grain))
  mat.colorNode = color.mul(seed.z.mul(0.86).add(0.39))
  mat.opacityNode = arcHeight.mul(strength)
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  return { mesh, start: start.value, end: end.value, bow: bow.value, time, strength, color: color.value }
}

export const dream: Factory = (_, light) => {
  const group = new T.Group(),
    body = new T.Group()
  const rng = random(567)
  group.add(body)
  // The purple night lifts from the horizon in three steps, one per decision.
  const dawn = uniform(0)
  const sky = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const xy = uv().sub(0.5)
  const horizon = exp(xy.y.add(0.18).pow2().mul(-47))
  const haze = exp(xy.dot(xy).mul(-15))
  sky.colorNode = mix(
    vec3(0.032, 0.018, 0.123),
    vec3(0.069, 0.026, 0.04).add(vec3(0.36, 0.096, 0.022).mul(horizon)),
    dawn,
  )
  sky.opacityNode = haze
  const aurora = new T.Mesh(new T.PlaneGeometry(18, 12), sky)
  aurora.position.set(0, 0.29, -3)
  aurora.renderOrder = -2
  group.add(aurora)

  const stars = arc((u) => {
    const a = u * 22.4,
      r = Math.sqrt(u) * 2.68
    return V(Math.cos(a) * r * 1.44, Math.sin(a) * r * 0.86, Math.cos(a * 2.31) * 0.96)
  }, 39)
  const galaxy = dust(light ? 6500 : 21000, () => {
    const i = Math.floor(rng() * stars.length),
      c = stars[i % 4 === 0 && i > 0 ? i - 1 : i]
    const r = rng() ** 0.65 * 3.61,
      theta = r * 1.57 + Math.floor(rng() * 3) * 2.094 + 0.38 * (rng() - 0.5)
    const h = Math.pow(rng(), 2) * 1.3
    const a = V(
      Math.cos(theta) * r + (rng() - 0.5) * h,
      Math.sin(theta) * r + (rng() - 0.5) * h,
      (rng() - 0.5) * (1.45 + h),
    )
    const b = c.clone().add(V(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.72 * rng() ** 3))
    return [a, b, i % 5 === 0 ? 0xff7632 : i % 3 === 0 ? 0xe4c99d : 0xb8bbff, 0.002 + rng() ** 4 * 0.011]
  })
  body.add(galaxy.mesh)
  body.position.set(0, 1.24, -3.65)
  const lamps = stars.map((s, i) => {
    const lamp = bloom(i % 5 === 0 ? 0xff7628 : 0xd1ddff, i % 5 === 0 ? 0.65 : 0.33)
    lamp.position.copy(s)
    body.add(lamp)
    const j = i < 11 ? 0 : i - 11
    const line = stroke([s, stars[j % 4 === 0 && j > 0 ? j - 1 : j]], i % 5 ? 0x939ffc : 0xffad59, 0.3)
    body.add(line)
    return { lamp, line }
  })
  const agent = bloom(amber, 0.94, 0.98)
  const wake = trail(light ? 170 : 360, rng)
  wake.color.setHex(amber)
  wake.strength.value = 0.92
  group.add(agent, wake.mesh)
  const nodes = [V(-1.77, 1.49, -0.39), V(0, 2.05, -0.53), V(1.77, 1.49, -0.39)]
  const links = nodes.slice(1).map((node, i) => {
    const line = stroke([nodes[i], node], 0xffda95, 0.5)
    group.add(line)
    return line
  })

  const proposals = [comparison(), attachment(), question()].map((memory, i) => {
    const x = 2.076 * (i - 1),
      y = i === 1 ? -0.54 : -0.32
    const stage = panel(memory.group)
    stage.group.position.x = x
    group.add(stage.group)
    const beacon = bloom(0xffcc83, 1, 0.85),
      duplicate = bloom(ice, 0.82, 0.84)
    const stream = trail(light ? 230 : 520, rng),
      merge = trail(light ? 100 : 250, rng)
    beacon.position.copy(nodes[i])
    merge.end.copy(nodes[i])
    merge.bow.set(0.12, 0.16, 0)
    group.add(beacon, duplicate, stream.mesh, merge.mesh)
    let resolved = 0,
      focus = 0
    return {
      update(time: number, dt: number, vote: boolean | null, active: boolean, progress: number) {
        const yes = vote === true,
          no = vote === false
        resolved = vote === null ? 0 : Math.min(1, resolved + dt * 1.25)
        const amount = smooth(resolved),
          picked = yes ? amount : 0
        focus = T.MathUtils.damp(focus, active ? 1 : 0, 5, dt)
        stage.group.position.y = y + 0.035 * Math.sin(time * 0.85 + 2 * i) + focus * 0.168
        stage.group.position.z = focus * 0.23
        stage.group.rotation.y = (1 - i) * 0.12 + Math.sin(time * 0.7 + i) * 0.019
        stage.group.scale.setScalar(0.986 + focus * 0.063)
        stage.update(yes ? mint : no ? coral : active ? amber : 0x656484, active)
        memory.update(picked, time)
        const blend = smooth(progress, i * 0.234, i * 0.234 + 0.46)
        duplicate.position
          .set(x * 0.74 + (i === 2 ? 0.84 : -0.85), i === 1 ? 1.23 : 2.16, 0.02)
          .lerp(nodes[i], blend)
        duplicate.material.opacity = 0.86 * (1 - blend)
        merge.start.copy(duplicate.position)
        merge.strength.value = 0.63 * (1 - blend)
        merge.time.value = time * 0.81
        beacon.scale.setScalar(0.85 + 0.29 * blend + 0.16 * Math.sin(time * 2 + i))
        beacon.material.color.setHex(yes ? mint : amber)
        stream.start.set(x, stage.group.position.y + 0.77, -0.34)
        if (no) stream.end.set(x + (i === 0 ? -1.32 : 1.35), -2.54, -0.67)
        else stream.end.copy(nodes[i])
        stream.color.setHex(no ? coral : mint)
        stream.bow.set((i === 0 ? -1 : 1) * (no ? 0.82 : 0.44), 0.19, -0.16)
        stream.time.value = time * 0.71
        stream.strength.value = amount * (0.41 + 0.46 * (1 - dawn.value))
        stream.mesh.visible = vote !== null
        return amount
      },
    }
  })

  // The seeker revisits old links even when the visitor pauses scrolling.
  const route = new T.CatmullRomCurve3(
    [nodes[0], V(-0.74, 0.93, 0.01), nodes[1], nodes[2], V(0.37, 1.19, 0.17), V(-0.7, 1.98, 0)],
    true,
  )
  return {
    group,
    update({ time, p, level, compact, live, dt }) {
      const votes = live?.votes ?? [null, null, null]
      const active = votes.indexOf(null)
      group.scale.setScalar(compact ? 0.94 : 1)
      const q = Math.max(smooth(p, 0.05, 0.82), dawn.value)
      galaxy.phase.value = q * 0.94
      galaxy.clock.value = time * 0.61
      galaxy.swirl.value = 0.022 + 0.13 * (1 - q)
      body.rotation.set(
        -0.45 + 0.22 * Math.sin(time * 0.32),
        0.29 * Math.sin(time * 0.31),
        0.059 * time + 0.6 * q,
      )
      body.scale.setScalar(1.03 + level * 0.14)
      lamps.forEach(({ lamp, line }, i) => {
        const fade = i % 4 || i === 0 ? 1 : 1 - q
        lamp.material.opacity = (0.53 + 0.36 * Math.sin(time * 1.6 + i)) * fade
        line.material.opacity = q * 0.39 * fade
      })
      const step = (time * 0.102 + 0.12 * q) % 1
      route.getPointAt(step, agent.position)
      agent.scale.setScalar(0.97 + level * 0.29)
      route.getPointAt((step + 0.923) % 1, wake.start)
      wake.end.copy(agent.position)
      wake.time.value = time * 1.49
      links.forEach((line) => {
        line.material.opacity = 0.19 + q * 0.44
      })
      let done = 0
      proposals.forEach((proposal, i) => {
        done += proposal.update(time, dt, votes[i] ?? null, active === i, q)
      })
      dawn.value = done / 3
    },
  }
}
