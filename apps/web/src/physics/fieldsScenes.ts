import * as T from 'three'
import { add, glow, mesh, randomSequence, tau, type Experiment } from './fieldScene'
import { dipole, electricLines, type Charge } from './fieldsMath'
import { curtains, planet, star, windParticles } from './fieldsSky'

export const fieldsInitial = {
  index: 0,
  charges: [
    { x: -1.2, y: 0, z: 0, q: 1 },
    { x: 1.2, y: 0, z: 0, q: -1 },
  ],
  magnet: 0,
  field: 1,
  frequency: 1.12,
  wind: 1.4,
  magnetosphere: false,
  eject: 0,
}
type Settings = typeof fieldsInitial & { move: (index: number, charge: Charge) => void }
type Lab = Experiment<Settings>

function paths(root: T.Object3D, n: number, width: number) {
  const g = new T.BufferGeometry()
  const coords = new Float32Array(n * width * 3)
  const geom = new T.BufferAttribute(coords, 3).setUsage(T.DynamicDrawUsage)
  const tags = new Float32Array(n * width * 2),
    edges: number[] = []
  const rand = randomSequence(238)
  for (let i = 0; i < n; i++) {
    const offset = rand()
    for (let j = 0; j < width; j++) {
      const k = i * width + j
      tags[2 * k] = j / (width - 1)
      tags[2 * k + 1] = offset
      if (j > 0) edges.push(k - 1, k)
    }
  }
  g.setAttribute('position', geom)
  g.setAttribute('trail', new T.BufferAttribute(tags, 2))
  g.setIndex(edges)
  const uniforms = {
    clock: { value: 0 },
    tint: { value: new T.Color(0xff6328) },
    cold: { value: new T.Color(0x33bcff) },
    opacity: { value: 0.118 },
    type: { value: 0 },
    split: { value: n / 2 },
    signA: { value: 1 },
    signB: { value: -1 },
  }
  const lines = add(
    root,
    new T.LineSegments(
      g,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
    attribute vec2 trail;
    varying vec3 shade;varying vec2 uv0;varying float gain;
    uniform vec3 tint,cold;
    uniform float clock,type,opacity,signA,signB,split;
    void main(){
      float sign=signA;
      if(type==0.)sign=float(gl_VertexID)/${width}. < split?signA:signB;
      float f=sign>0.?trail.x:1.-trail.x;
      float amp=.27+.93*trail.y*trail.y;
      gain=opacity*amp;
      if(type==0.){
        gain*=1.-smoothstep(3.,6.2,length(position));
        shade=mix(cold,tint,smoothstep(.06,.7,f));
      }else shade=mix(tint,cold,trail.y);
      uv0=vec2(f,trail.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
        fragmentShader: `
   varying vec3 shade;varying vec2 uv0;varying float gain;
   uniform float clock;
   void main(){
    float p=fract(uv0.x*2.+uv0.y*13.-clock*(.19+.22*uv0.y));
    float pulse=pow(p,18.);
    gl_FragColor=vec4(shade+vec3(pulse*.29),gain*(.42+pulse*7.2));
   }`,
      }),
    ),
  )
  lines.frustumCulled = false
  return { lines, coords, geom, uniforms }
}
function distance(camera: T.PerspectiveCamera, ratio: number, d: number, span: number) {
  camera.position.z = Math.max(d, (d * span) / ratio)
}

const electric: Lab = ({ root, canvas, camera }) => {
  const count = 2048,
    steps = 88
  const lines = paths(root, count, steps)
  lines.uniforms.opacity.value = 0.095
  const charges = [0, 1].map(() => {
    const node = add(root, new T.Group())
    const sphere = mesh(node, new T.SphereGeometry(0.113, 40, 28), new T.MeshBasicMaterial())
    const lamp = glow(node, 0xffffff, 1.26)
    const minus = new T.MeshBasicMaterial({ color: 0x050607, depthTest: false })
    const h = mesh(node, new T.BoxGeometry(0.12, 0.022, 0.01), minus)
    const v = mesh(node, new T.BoxGeometry(0.021, 0.12, 0.01), minus)
    h.renderOrder = v.renderOrder = 8
    return { node, sphere, lamp, h, v }
  })
  let state: Settings | undefined,
    drag = -1,
    last = '',
    lastUpdate = -1
  const pointer = new T.Vector2(),
    ray = new T.Raycaster()
  function local(e: PointerEvent) {
    const b = canvas.getBoundingClientRect()
    pointer.set(((e.clientX - b.left) * 2) / b.width - 1, 1 - ((e.clientY - b.top) * 2) / b.height)
    ray.setFromCamera(pointer, camera)
    return ray.ray.clone().applyMatrix4(root.matrixWorld.clone().invert())
  }
  return {
    press(e) {
      if (!state) return false
      const r = local(e)
      drag = charges.findIndex((c) => r.distanceToPoint(c.node.position) < 0.31)
      if (drag < 0) return false
      state.move(drag, state.charges[drag])
      return true
    },
    move(e) {
      if (!state || drag < 0) return
      const old = state.charges[drag],
        hit = new T.Vector3()
      if (!local(e).intersectPlane(new T.Plane(new T.Vector3(0, 0, 1), -old.z), hit)) return
      const x = T.MathUtils.clamp(hit.x, -2.4, 2.4),
        y = T.MathUtils.clamp(hit.y, -1.5, 1.5)
      state.move(drag, { ...old, x, y })
    },
    release() {
      drag = -1
    },
    advance({ v, aspect, tour, time }) {
      state = v
      distance(camera, aspect, 7.45, 1.15)
      const [a, b] = v.charges.map((c) => ({ ...c }))
      if (tour) {
        b.y = 0.81 * Math.sin(time * 0.62)
        a.y = -b.y
        a.z = 0.5 * Math.cos(time * 0.34)
        b.q = time > 10 ? 1 : -1
      }
      const next = JSON.stringify([a, b])
      if (next !== last && (!tour || time - lastUpdate > 0.08)) {
        last = next
        lastUpdate = time
        lines.uniforms.split.value = electricLines(a, b, lines.coords, count, steps)
        lines.uniforms.signA.value = Math.sign(a.q)
        lines.uniforms.signB.value = Math.sign(b.q)
        lines.geom.needsUpdate = true
        charges.forEach(({ node, sphere, lamp, v }, i) => {
          const c = i ? b : a
          node.position.set(c.x, c.y, c.z)
          const tint = c.q < 0 ? 0xff815d : 0x49caff
          ;(sphere.material as T.MeshBasicMaterial).color.setHex(tint)
          lamp.material.color.setHex(tint)
          node.scale.setScalar(0.97 + 0.12 * Math.abs(c.q))
          v.visible = c.q > 0
        })
      }
      lines.uniforms.clock.value = time
      root.rotation.y = tour ? Math.sin(time * 0.41) * 0.46 : 0
      const inverse = root.getWorldQuaternion(new T.Quaternion()).invert()
      charges.forEach(({ v, h }) => {
        h.quaternion.copy(inverse)
        v.quaternion.copy(inverse)
      })
      return '2,048 streamlines · ' + (a.q * b.q < 0 ? 'Opposite charges' : 'Like charges')
    },
  }
}

function dipoleMesh(root: T.Group, n: number, samples: number, wire: boolean) {
  const lines = paths(root, n, samples)
  const rng = randomSequence(1129)
  lines.uniforms.type.value = 1
  lines.uniforms.tint.value.setHex(0x47cfff)
  lines.uniforms.cold.value.setHex(0xa864ff)
  lines.uniforms.opacity.value = wire ? 0.18 : 0.17
  let offset = 0
  for (let i = 0; i < n; i++) {
    const phi = rng() * tau
    const radius = (wire ? 0.29 : 1.05) + rng() ** 2 * (wire ? 1.44 : 2.8)
    const y = 4.4 * (rng() - 0.5)
    for (let k = 0; k < samples; k++) {
      const angle = k / (samples - 1)
      const [x0, y0, z0] = wire
        ? [radius * Math.cos(angle * tau), y, radius * Math.sin(angle * tau)]
        : dipole(angle * Math.PI, radius, phi)
      lines.coords[offset++] = x0
      lines.coords[offset++] = y0
      lines.coords[offset++] = z0
    }
  }
  lines.geom.needsUpdate = true
  return lines
}
const magnetic: Lab = ({ root, camera, refresh }) => {
  const bar = add(root, new T.Group())
  const core = add(root, new T.Group())
  const earth = planet(core, 0.89, refresh)
  const conductor = add(root, new T.Group())
  const wire = dipoleMesh(conductor, 425, 122, true)
  mesh(
    conductor,
    new T.CylinderGeometry(0.095, 0.095, 5.16, 48),
    new T.MeshStandardMaterial({ color: 0xcd7d44, roughness: 0.22, metalness: 0.46 }),
  )
  for (const sign of [-1, 1]) {
    mesh(
      bar,
      new T.CylinderGeometry(0.26, 0.26, 0.68, 36),
      new T.MeshStandardMaterial({ color: sign > 0 ? 0xef4237 : 0x2464ed, roughness: 0.28, metalness: 0.27 }),
      0,
      sign * 0.34,
    )
    mesh(
      bar,
      new T.CylinderGeometry(0.265, 0.265, 0.032, 36),
      new T.MeshBasicMaterial({ color: 0xdfecff }),
      0,
      sign * 0.615,
    )
  }
  const loops = dipoleMesh(root, 856, 100, false)
  return {
    advance({ v, time, tour, aspect }) {
      const mode = tour ? Math.floor(time / 5.34) : v.magnet
      distance(camera, aspect, 8.5, 1.24)
      bar.visible = mode === 0
      conductor.visible = mode === 1
      core.visible = mode === 2
      root.rotation.set(0.42 + 0.29 * Math.sin(time * 0.3), 0.16, 0.32)
      loops.lines.visible = mode !== 1
      loops.lines.rotation.z = mode === 2 ? -0.23 : 0
      earth.sphere.rotation.y = time * 0.19
      for (const m of [loops, wire]) {
        m.uniforms.opacity.value = 0.185 * v.field
        m.uniforms.clock.value = time
      }
      return [
        'Dipole · north to south outside',
        'Current · circles around the wire',
        'Planet · tilted dipole',
      ][mode]
    },
    stop() {
      earth.stop()
    },
  }
}

const light: Lab = ({ root, camera }) => {
  const positive = mesh(
    root,
    new T.SphereGeometry(0.106, 48, 24),
    new T.MeshBasicMaterial({ color: 0xffdfa6 }),
  )
  positive.add(glow(new T.Group(), 0xff9155, 0.87))
  const tint = [0x32dfff, 0xd081ff]
  const waves = tint.map((color, index) => {
    const g = new T.PlaneGeometry(6, 1, 360, 1)
    const surface = mesh(
      root,
      g,
      new T.MeshBasicMaterial({
        color,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.21,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    const points = new T.BufferAttribute(new Float32Array(361 * 3), 3)
    const edge = add(
      root,
      new T.Line(
        new T.BufferGeometry().setAttribute('position', points),
        new T.LineBasicMaterial({ color, transparent: true, opacity: 0.88 }),
      ),
    )
    edge.frustumCulled = false
    const arrows = Array.from({ length: 23 }, () =>
      add(root, new T.ArrowHelper(new T.Vector3(0, 1, 0), new T.Vector3(), 0.6, color, 0.08, 0.04)),
    )
    return { surface, points, arrows, index }
  })
  const fronts = Array.from({ length: 6 }, () =>
    mesh(
      root,
      new T.SphereGeometry(1, 72, 48),
      new T.ShaderMaterial({
        uniforms: { visibility: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying float glow;void main(){vec4 p=modelViewMatrix*vec4(position,1.);
     glow=(1.-normal.y*normal.y)*pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz))),3.);
     gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying float glow;uniform float visibility;void main(){gl_FragColor=vec4(.14,.55,1.,glow*visibility);}`,
      }),
    ),
  )
  return {
    advance({ v, time, tour, aspect }) {
      distance(camera, aspect, 7.7, 1.35)
      root.rotation.set(0.4 + 0.17 * Math.sin(time * 0.57), -0.18 - 0.22 * Math.cos(time * 0.27), 0.09)
      const f = tour ? 1.18 : v.frequency
      const origin = -2.76
      positive.position.set(origin, 0.29 * Math.sin(time * tau * f), 0)
      fronts.forEach((m, i) => {
        const radius = (((time * f + i) % fronts.length) / f) * 2.2
        m.position.setX(origin)
        m.scale.setScalar(Math.max(radius, 0.01))
        ;(m.material as T.ShaderMaterial).uniforms.visibility.value = 1.1 * Math.exp(-radius * 0.47)
      })
      function amplitude(r: number) {
        return 0.82 * Math.sin(tau * f * (time - r / 2.2)) * Math.min(1, r * 3)
      }
      for (const { surface, points, arrows, index } of waves) {
        const pos = surface.geometry.attributes.position
        for (let i = 0; i <= 360; i++) {
          const d = (i / 360) * 5.6,
            a = amplitude(d)
          const x = origin + d,
            y = index ? 0 : a,
            z = index ? a : 0
          points.setXYZ(i, x, y, z)
          pos.setXYZ(i, x, y, z)
          pos.setXYZ(i + 361, x, 0, 0)
        }
        arrows.forEach((arrow, i) => {
          const d = (i + 1) * 0.24,
            a = amplitude(d)
          arrow.position.set(origin + d, 0, 0)
          arrow.setDirection(
            index ? new T.Vector3(0, 0, Math.sign(a) || 1) : new T.Vector3(0, Math.sign(a) || 1, 0),
          )
          arrow.setLength(Math.max(0.01, Math.abs(a)), Math.min(0.072, Math.abs(a)), 0.042)
        })
        pos.needsUpdate = true
        points.needsUpdate = true
      }
      return 'Cyan E · Violet cB · ' + f.toFixed(2) + ' cycles/s'
    },
  }
}

const aurora: Lab = ({ root, camera, refresh }) => {
  const osc = add(root, new T.Group())
  const earth = planet(osc, 1.52, refresh),
    veil = curtains(osc, 1.52),
    wind = windParticles(root)
  const lines = dipoleMesh(osc, 215, 110, false)
  return {
    advance({ v, time, tour, aspect }) {
      const force = tour ? 0.23 + 1.55 * Math.min(1, time / 9) : v.wind
      distance(camera, aspect, tour ? 7.6 - 2.3 * Math.min(1, time / 10) : 6.0, 1.1)
      osc.rotation.set(0.44 + 0.095 * Math.sin(time * 0.32), 0.26, 0.27)
      osc.position.set(0.06, -0.47, 0)
      earth.sphere.rotation.y = -1.62 + time * 0.057
      lines.lines.visible = tour ? time < 5 : v.magnetosphere
      lines.uniforms.opacity.value = 0.09
      lines.uniforms.clock.value = time
      veil.time.value = wind.time.value = time
      veil.wind.value = wind.wind.value = force
      return 'Solar wind · ' + force.toFixed(1) + '× · Earth’s polar oval'
    },
    stop() {
      earth.stop()
    },
  }
}

const sun: Lab = ({ root, camera }) => {
  const model = add(root, new T.Group())
  const solar = star(model, 2.77)
  const n = 650,
    steps = 92
  const loops = paths(model, n, steps)
  loops.uniforms.type.value = 2
  loops.uniforms.tint.value.setHex(0xff4014)
  loops.uniforms.cold.value.setHex(0xffb83c)
  loops.uniforms.opacity.value = 0.215
  const dice = randomSequence(659)
  const strands = Array.from({ length: n }, () => [dice(), dice(), dice(), dice()])
  const burst = glow(model, 0xff8133, 1.6)
  burst.position.set(0, 3.12, 0)
  const core = glow(model, 0xffcb78, 0.59)
  core.position.copy(burst.position)
  let last = -1,
    trigger = 0
  return {
    advance({ v, time, aspect }) {
      if (last !== v.eject) {
        last = v.eject
        trigger = v.eject === 0 ? time - 2 : time - 4.8
      }
      distance(camera, aspect, 7.05, 1.37)
      model.position.y = -2.89
      model.rotation.y = 0.13 * Math.cos(time * 0.22)
      model.rotation.x = 0.31
      const cycle = (time - trigger) % 11
      const p = T.MathUtils.smoothstep(cycle, 4.5, 5.55),
        recovery = T.MathUtils.smoothstep(cycle, 8.9, 11)
      const connected = p * (1 - recovery)
      const hot = Math.exp(-(((cycle - 5.06) / 0.46) ** 2))
      solar.clock.value = time
      solar.flare.value = hot * 0.42
      loops.uniforms.clock.value = time * 1.45
      core.material.opacity = hot
      burst.material.opacity = 0.13 + hot
      let index = 0
      for (let i = 0; i < n; i++) {
        const [a, b, c, d] = strands[i],
          sign = i % 2 ? 1 : -1
        const outer = 1.52 + 0.38 * b,
          inner = 0.19 + 0.35 * a,
          skew = 0.13 * Math.sin(time * 0.57 + i)
        const height = 1.21 + 0.95 * a + 0.17 * c
        for (let k = 0; k < steps; k++) {
          const u = k / (steps - 1),
            arch = Math.sin(u * Math.PI)
          const foot = outer * (1 - u) + inner * u
          const initial = sign * (foot - arch * (0.41 + 0.28 * c + skew))
          const target = sign * ((i % 4 < 2 ? outer : inner) * (1 - 2 * u))
          const x = initial * (1 - connected) + target * connected
          const z = (d - 0.5) * 1.12 + arch * (0.42 * c + skew)
          const radius = Math.sqrt(2.77 ** 2 - x * x - z * z)
          const y =
            radius +
            arch * (height * (1 - connected) + connected * (i % 4 < 2 ? 2.01 + 0.17 * b : 0.47 + 0.28 * c)) -
            0.065
          loops.coords[index++] = x
          loops.coords[index++] = y
          loops.coords[index++] = z
        }
      }
      loops.geom.needsUpdate = true
      return cycle < 4.5
        ? 'Coronal loops · confined plasma'
        : cycle < 5.55
          ? 'Reconnection · energy release'
          : 'New field connections'
    },
  }
}
export const fieldExperiments: Lab = (space) => [electric, magnetic, light, aurora, sun][space.stage](space)
