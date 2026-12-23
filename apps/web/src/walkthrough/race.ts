import * as T from 'three/webgpu'
import { attribute, cos, float, fract, max, mix, positionLocal, sin, uniform, vec3 } from 'three/tsl'
import type { Factory, Live } from './contract'
import type { Beat, Run } from './schema'
import { arc, bloom, dust, random, smooth, stroke, V } from './form'

type Pair = NonNullable<Live['race']>
type Marker = { tick: number; u: number }
type Pause = { kind: 'question' | 'failure' | 'preflight'; start: number; end: number; u: number }
type Track = { timing: Marker[]; pauses: Pause[] }

const tau = Math.PI * 2
const checkpoints = [0.205, 0.45, 0.69, 0.945]
const metals = [0x776e70, 0xd77946, 0xd6e4ef, 0xffc34f]

// Both fleets get the same clock. A faster run can finish while its ghost is
// still on the course. The remainder of the shot holds on the outcome.
export function raceTick(p: number, pair: Pair) {
  return T.MathUtils.clamp(p / 0.74, 0, 1) * Math.max(pair.first.ticks, pair.second.ticks)
}

// Distance encodes completed milestones, not fraction of an individual run.
// The timeline maps elapsed ticks to equivalent physical positions on both
// courses. A failed check stays at the fault until the builder repairs it.
function track(run: Run): Track {
  const timing: Marker[] = [{ tick: 0, u: 0 }],
    pauses: Pause[] = []
  const mark = (beat: Beat | undefined, u: number) => {
    if (beat) timing.push({ tick: beat.tick, u })
  }
  const events = run.events
  const question = events.find((e) => e.id === 'revenue')
  const answer = events.find((e) => e.kind === 'answered')
  mark(question, 0.077)
  if (question && answer) {
    pauses.push({ kind: 'question', start: question.tick, end: answer.tick, u: 0.077 })
    mark(answer, 0.077)
  }
  mark(
    events.find((e) => e.kind === 'recalled'),
    0.077,
  )
  mark(
    events.find((e) => e.chapter === 5 && e.kind === 'handoff'),
    checkpoints[0],
  )
  for (let layer = 1; layer <= 3; layer++) {
    const batch = events.filter((e) => e.layer === layer && e.chapter >= 6 && e.chapter <= 8)
    const finish = checkpoints[layer],
      atCheck = T.MathUtils.lerp(checkpoints[layer - 1], finish, 0.59)
    // Preserve equal progress up to the last shared builder handoff, even
    // when only one run applies the early check immediately afterwards.
    mark(
      batch.find((e) => e.chapter === 6 && e.kind === 'handoff'),
      T.MathUtils.lerp(checkpoints[layer - 1], finish, 0.47),
    )
    let u = atCheck
    for (const e of batch) {
      if (e.kind === 'failed') {
        const repair = batch.find((r) => r.kind === 'repaired' && r.attempt === e.attempt && r.tick > e.tick)
        mark(e, u)
        mark(repair, u)
        pauses.push({ kind: 'failure', start: e.tick, end: repair?.tick ?? run.ticks, u })
      } else if (e.kind === 'preflight') {
        mark(e, u)
        const checking = batch.find((r) => r.kind === 'started' && r.tick > e.tick)
        pauses.push({ kind: 'preflight', start: e.tick, end: checking?.tick ?? e.tick, u })
      } else if (e.kind === 'rejected') {
        u = T.MathUtils.lerp(u, finish, 0.55)
        mark(e, u)
      } else if (e.kind === 'approved') {
        mark(e, finish)
      }
    }
  }
  mark(
    events.find((e) => e.kind === 'accepted'),
    1,
  )
  return { timing, pauses }
}

function position(track: Track, tick: number) {
  const { timing } = track
  for (let i = 1; i < timing.length; i++) {
    const a = timing[i - 1],
      b = timing[i]
    if (tick < b.tick) return T.MathUtils.lerp(a.u, b.u, (tick - a.tick) / Math.max(1, b.tick - a.tick))
  }
  return timing[timing.length - 1].u
}

function river(u: number, lane: number, across = 0) {
  const a = tau * u
  return V(
    -2.75 + 5.47 * u,
    lane + 0.34 * Math.sin(a - 0.87) + 0.123 * Math.sin(2 * a) + 0.55 * u - 0.24 + across,
    0.42 * Math.cos(a) - 0.11 * Math.sin(a * 2) + 0.19 * across,
  )
}

// Persistent contour lines, drawn as one vertex-coloured mesh per river.
function channels(lane: number, ghost: boolean, light: boolean) {
  const count = light ? 13 : 29,
    steps = light ? 94 : 157
  const positions: number[] = [],
    colors: number[] = []
  for (let j = 0; j < count; j++) {
    const k = (j / (count - 1) - 0.5) * 2
    const tint = new T.Color(ghost ? 0x91b9d5 : 0xff8956)
    const bright = Math.abs(k) === 1 ? 0.63 : j % 3 === 0 ? 0.27 : 0.12
    const stream = arc((u) => {
      const across = k * (0.182 + 0.044 * Math.sin(3 * tau * u)) + 0.025 * Math.sin(7 * tau * u + j * 0.23)
      const at = river(u, lane, across)
      at.z += 0.13 * k + 0.033 * Math.cos(7 * tau * u + j * 0.15)
      return at
    }, steps)
    for (let i = 0; i < steps; i++) {
      positions.push(...stream[i].toArray(), ...stream[i + 1].toArray())
      const gain = bright * (0.74 + 0.2 * Math.sin(i * 0.33 - j * 0.3))
      for (let v = 0; v < 2; v++) colors.push(tint.r * gain, tint.g * gain, tint.b * gain)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const m = new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  return new T.LineSegments(g, m)
}

// Every shard follows the same parametric curve as the contour lines. Their
// angular and lateral spread gives the leading group a turbulent wake.
function stream(lane: number, ghost: boolean, light: boolean) {
  const rng = random(428),
    count = light ? 2200 : 6600
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -0.56, 0, 1.4, 0, 0, -1, 0.56, 0], 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3))
  const seeds = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) seeds.set([rng(), (rng() - 0.5) * 2, (rng() - 0.5) * 2, rng()], 4 * i)
  geometry.setAttribute('currentSeed', new T.InstancedBufferAttribute(seeds, 4))
  geometry.instanceCount = count
  const material = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  material.forceSinglePass = true
  const seed = attribute('currentSeed', 'vec4')
  const clock = uniform(0),
    head = uniform(0),
    speed = uniform(1)
  const behind = fract(seed.x.add(clock.mul(seed.w.mul(0.11).add(0.13)))).pow(1.8)
  const along = head.sub(behind.mul(0.29))
  const u = max(along, 0)
  const a = u.mul(tau)
  const phase = clock.mul(3).sub(behind.mul(19)).add(seed.w.mul(2))
  const width = behind.mul(0.18).add(0.033).mul(speed)
  const across = seed.y.add(sin(phase).mul(0.43)).mul(width)
  const xyz = vec3(
    u.mul(5.47).sub(2.75),
    sin(a.sub(0.87))
      .mul(0.34)
      .add(sin(a.mul(2)).mul(0.123))
      .add(u.mul(0.55))
      .add(lane - 0.24)
      .add(across),
    cos(a)
      .mul(0.42)
      .sub(sin(a.mul(2)).mul(0.11))
      .add(across.mul(0.19))
      .add(seed.z.mul(width)),
  )
  const size = seed.w.pow(4).mul(0.011).add(0.004)
  material.positionNode = xyz.add(positionLocal.mul(size))
  const hue = uniform(new T.Color(ghost ? 0x98c4eb : 0xff6b2e))
  const tip = uniform(new T.Color(ghost ? 0xc2d1ff : 0xffefb6))
  material.colorNode = mix(hue, tip, seed.w.pow(2)).mul(behind.oneMinus().mul(0.83).add(0.17))
  material.opacityNode = behind
    .oneMinus()
    .mul(along.div(0.018).clamp(0, 1))
    .mul(float(ghost ? 0.42 : 0.81))
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  return { mesh, clock, head, speed }
}

function runner(ghost: boolean, light: boolean) {
  const group = new T.Group(),
    fleet = new T.Group()
  fleet.name = ghost ? 'First fleet' : 'Second fleet'
  const lane = ghost ? 0.78 : -0.8
  const color = ghost ? 0xbcdcff : 0xffb146
  const channel = channels(lane, ghost, light)
  const flow = stream(lane, ghost, light)
  const anchor = new T.Group()
  anchor.name = ghost ? 'First run' : 'Second run'
  anchor.position.copy(river(0.22, lane)).y += ghost ? 0.52 : -0.54
  const beacon = bloom(color, 1.22)
  const core = new T.Mesh(
    new T.OctahedronGeometry(0.083),
    new T.MeshBasicMaterial({
      color: ghost ? 0xc0d5e7 : 0xfff9e9,
      transparent: true,
      opacity: ghost ? 0.6 : 1,
    }),
  )
  fleet.add(beacon, core)
  const riders = Array.from({ length: 5 }, (_, i) => {
    const lamp = bloom(i === 0 ? 0xfff5de : color, 0.32)
    fleet.add(lamp)
    return lamp
  })
  const gates = checkpoints.map((u, i) => {
    const gate = new T.Group()
    gate.position.copy(river(u, lane))
    const glow = bloom(metals[i], 0.89)
    const rim = new T.Mesh(
      new T.TorusGeometry(0.292, 0.025, 8, 48),
      new T.MeshStandardMaterial({
        color: metals[i],
        emissive: metals[i],
        roughness: 0.27,
        metalness: 0.47,
      }),
    )
    const inner = new T.Mesh(
      new T.TorusGeometry(0.242, 0.005, 5, 40),
      new T.MeshBasicMaterial({
        color: metals[i],
        transparent: true,
        opacity: 0.72,
      }),
    )
    rim.rotation.y = inner.rotation.y = 1.05
    gate.add(rim, inner, glow)
    group.add(gate)
    return { rim, glow }
  })
  const warning = bloom(0xff452a, 1.74)
  const stop = stroke(
    arc((t) => V(Math.cos(t * tau), Math.sin(t * tau), 0), 64),
    0xff4c29,
    1,
  )
  // Leave a small record of the silver check after the brief live pulse.
  const caught = stroke([V(-0.09, 0, 0), V(-0.02, -0.07, 0), V(0.1, 0.09, 0)], 0x75ffab)
  const cracked = stroke(
    [V(-0.04, 0.11, 0), V(0.042, 0.02, 0), V(-0.038, -0.02, 0), V(0.04, -0.11, 0)],
    0xff7044,
  )
  group.add(anchor, fleet, flow.mesh, channel, warning, stop, caught, cracked)
  let lastRun: Run | undefined, course: Track | undefined
  return {
    group,
    update(run: Run | undefined, tick: number, time: number, p: number) {
      if (run !== lastRun) {
        course = run ? track(run) : undefined
        lastRun = run
      }
      const u = course ? position(course, tick) : 0
      const interruption = course?.pauses.find((q) => tick >= q.start && tick < q.end)
      const stalled = !!interruption && interruption.kind !== 'preflight'
      fleet.position.copy(river(u, lane))
      fleet.userData.u = u
      fleet.userData.status = interruption?.kind ?? (u === 1 ? 'delivered' : 'moving')
      fleet.userData.tick = tick
      const alpha = ghost ? 0.68 - 0.45 * smooth(p, 0.724, 0.79) : 1
      channel.material.opacity = alpha
      core.rotation.set(time * 0.71, time * 1.22, time)
      core.material.opacity = alpha
      beacon.material.opacity = alpha * (0.87 + 0.13 * Math.cos(time * 4))
      flow.head.value = u
      flow.clock.value = time
      flow.speed.value = stalled ? 0.52 : 1
      gates.forEach(({ rim, glow }, i) => {
        const reached = u >= checkpoints[i]
        rim.material.emissiveIntensity = reached ? 0.72 : 0.14
        glow.material.opacity = (reached ? 0.86 : 0.09) * alpha
      })
      riders.forEach((lamp, i) => {
        const theta = (i * tau) / 5 + time * 0.83
        lamp.position.set(-0.15 - 0.095 * (i % 2), Math.sin(theta) * 0.152, Math.cos(theta) * 0.152)
        lamp.material.opacity = alpha
      })
      warning.visible = stop.visible = !!interruption
      const silver = course?.pauses.find(
        (q) => q.u > checkpoints[1] && q.u < checkpoints[2] && tick >= q.start,
      )
      cracked.visible = silver?.kind === 'failure'
      caught.visible = silver?.kind === 'preflight'
      if (silver) {
        const symbol = caught.visible ? caught : cracked
        symbol.position.copy(river(silver.u, lane, 0.42))
        symbol.material.opacity = 1 - 0.45 * smooth(tick, silver.end, silver.end + 24)
      }
      if (interruption) {
        const hue =
          interruption.kind === 'failure' ? 0xff3824 : interruption.kind === 'question' ? 0xffb13b : 0x73ffb6
        warning.material.color.setHex(hue)
        stop.material.color.setHex(hue)
        warning.position.copy(river(interruption.u, lane))
        stop.position.copy(warning.position)
        stop.scale.setScalar(0.26 + 0.17 * (0.5 + 0.5 * Math.cos(time * 7)))
      }
    },
  }
}

export const race: Factory = (_, light) => {
  const group = new T.Group()
  const ghost = runner(true, light),
    current = runner(false, light)
  const dawn = bloom(0xff7642, 5.5, 0.72)
  dawn.position.set(2.22, 1.64, -1.75)
  const sky = new T.Group()
  sky.position.copy(dawn.position)
  for (let i = 0; i < 10; i++) {
    const r = 0.53 + i * 0.059
    sky.add(
      stroke(
        arc((t) => V(r * Math.cos(t * Math.PI), r * Math.sin(t * Math.PI), 0)),
        0xffb567,
        0.29 - i * 0.019,
      ),
    )
  }
  const rng = random(118)
  const lightField = dust(light ? 550 : 1720, () => {
    const at = V((rng() - 0.5) * 6, (rng() - 0.5) * 4.2, -1 - rng() * 2)
    return [at, at, rng() < 0.7 ? 0xcf652d : 0xf9ddbc, 0.002 + rng() ** 4 * 0.013]
  })
  group.add(dawn, sky, lightField.mesh, ghost.group, current.group)
  return {
    group,
    update({ live, p, time, compact }) {
      const pair = live?.race
      const tick = pair ? raceTick(p, pair) : 0
      ghost.update(pair?.first, tick, time, p)
      current.update(pair?.second, tick, time, p)
      group.scale.setScalar(compact ? 0.92 : 1)
      const rise = smooth(p, 0, 0.64)
      dawn.position.y = sky.position.y = 1.19 + rise * 0.44
      dawn.material.opacity = 0.29 + 0.41 * rise
      lightField.clock.value = time * 0.55
    },
  }
}
