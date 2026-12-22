import * as T from 'three'
import { useEffect, useRef, useState } from 'react'
import { clamp, usePlaying } from './hooks'
import { mesh, metal, tau, drag, studio } from './studio'

function engraving(text: string, marks: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = 1536
  const ctx = c.getContext('2d')!
  ctx.translate(768, 768)
  ctx.textAlign = 'center'
  ctx.font = 'bold 48px monospace'
  for (let j = 0; j < text.length; j++) {
    ctx.fillStyle = j < 10 ? '#ff6327' : '#f5efde'
    ctx.fillText(text[j], 0, -660)
    ctx.rotate(tau / text.length)
  }
  if (marks)
    for (let j = 0; j < 240; j++) {
      ctx.fillStyle = j % 20 ? '#c9ccce' : '#ff6730'
      ctx.fillRect(-1, -744, j % 10 ? 2 : 5, j % 10 ? 10 : 24)
      ctx.rotate(tau / 240)
    }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}

function buildLens() {
  const group = new T.Group()
  const barrel = metal(0x272830, 0.315, 0.83),
    dark = metal(0x121215, 0.39, 0.54),
    chrome = metal(0xbac3ca, 0.18),
    orange = metal(0xff5914, 0.25, 0.62)
  const parts = Array.from({ length: 6 }, () => new T.Group())
  group.add(...parts)
  // Revolve a closed, bevelled cross section around the optical axis.
  function shell(i: number, r: number, inner: number, z: number, h: number, m: T.Material) {
    const d = Math.min(0.015, h / 3, (r - inner) / 3)
    const path = [
      [inner, -h / 2 + d],
      [inner + d, -h / 2],
      [r - d, -h / 2],
      [r, -h / 2 + d],
      [r, h / 2 - d],
      [r - d, h / 2],
      [inner + d, h / 2],
      [inner, h / 2 - d],
      [inner, -h / 2 + d],
    ]
    const obj = mesh(
      parts[i],
      new T.LatheGeometry(
        path.map(([x, y]) => new T.Vector2(x, y)),
        144,
      ),
      m,
      0,
      0,
      z,
    )
    obj.rotation.x = Math.PI / 2
  }
  function knurl(i: number, r: number, z: number, h: number, count: number, m: T.Material) {
    const ribs = new T.InstancedMesh(new T.BoxGeometry(0.022, 0.028, h), m, count)
    const matrix = new T.Matrix4()
    for (let k = 0; k < count; k++) {
      const a = (k * tau) / count
      ribs.setMatrixAt(k, matrix.makeRotationZ(a).setPosition(Math.cos(a) * r, Math.sin(a) * r, z))
    }
    parts[i].add(ribs)
  }
  shell(0, 0.91, 0.62, -1.1, 0.2, chrome)
  shell(0, 1.02, 0.59, -0.89, 0.25, barrel)
  shell(0, 1.035, 0.92, -0.81, 0.045, orange)
  shell(1, 1.1, 0.89, -0.59, 0.38, dark)
  knurl(1, 1.097, -0.59, 0.32, 160, barrel)
  shell(1, 1.105, 0.86, -0.37, 0.05, chrome)
  shell(2, 1.07, 0.68, -0.15, 0.38, barrel)
  for (let j = 0; j < 7; j++) shell(2, 1.085, 1, -0.32 + j * 0.04, 0.023, dark)
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13
    const blade = mesh(
      parts[2],
      new T.CircleGeometry(0.361, 32),
      metal(0x202026 + i * 0x010101, 0.35),
      Math.sin(a) * 0.63,
      Math.cos(a) * 0.63,
      0.055,
    )
    blade.rotation.y = 0.085 * Math.sin(a + 0.45)
    blade.rotation.x = -0.085 * Math.cos(a + 0.45)
  }
  shell(3, 1.17, 0.94, 0.34, 0.54, dark)
  knurl(3, 1.17, 0.34, 0.46, 186, barrel)
  shell(3, 1.174, 1, 0.64, 0.055, orange)
  shell(4, 1.135, 0.855, 0.76, 0.18, barrel)
  for (let i = 0; i < 10; i++) shell(4, 0.93 - i * 0.014, 0.908 - i * 0.014, 0.84 - i * 0.007, 0.03, dark)
  shell(5, 1.19, 0.945, 0.975, 0.25, barrel)
  shell(5, 1.18, 1.142, 1.098, 0.023, chrome)
  shell(5, 0.968, 0.93, 1.102, 0.021, dark)
  mesh(
    parts[5],
    new T.RingGeometry(0.945, 1.148, 160),
    engraving(
      'SR OPTICS    •    ASPHERICAL    1 : 1.4   /   50 MM     •     Ø  77     •     MADE IN DELHI      ',
      true,
    ),
    0,
    0,
    1.103,
  )
  const glass = new T.MeshPhysicalMaterial({
    color: 0x193259,
    roughness: 0.055,
    metalness: 0.45,
    clearcoat: 1,
    iridescence: 0.95,
    iridescenceIOR: 1.55,
    transparent: true,
    opacity: 0.48,
    envMapIntensity: 1.65,
  })
  for (const [i, z, r] of [
    [0, -1, 0.6],
    [1, -0.59, 0.89],
    [3, 0.32, 0.94],
    [4, 0.764, 0.82],
  ]) {
    const lens = mesh(parts[i], new T.SphereGeometry(r, 96, 48), glass, 0, 0, z)
    lens.scale.z = 0.22
    shell(i, r * 0.72, r * 0.702, z - 0.055, 0.027, chrome)
  }
  return { group, parts, barrel, orange }
}

export function Lens() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [split, separate] = useState(27),
    [finish, tint] = useState(0),
    [spin, turn] = usePlaying()
  const v = useRef({ split, finish, spin })
  v.current = { split, finish, spin }
  useEffect(() => {
    const canvas = ref.current!,
      s = studio(canvas, 'lens')
    if (!s) return
    const { group, parts, barrel, orange } = buildLens()
    s.scene.add(group)
    s.key(0xffdebc, 2, 2, 4, 2)
    s.key(0x8ab9ff, 4, -4, 2, -2)
    s.key(0xff682b, 3, 1, -3, -3)
    let yaw = -0.87,
      pitch = 0.38,
      amount = 0,
      phase = 0
    drag(canvas, (dx, dy) => {
      yaw += dx * tau
      pitch = clamp(pitch + dy * 4, -1.5, 1.5)
      turn(false)
    })
    const wheel = (e: WheelEvent) => {
      if ((v.current.split === 100 && e.deltaY > 0) || (v.current.split === 0 && e.deltaY < 0)) return
      e.preventDefault()
      separate((p) => clamp(p + e.deltaY * (e.deltaMode ? 2 : 0.12), 0, 100))
    }
    canvas.addEventListener('wheel', wheel, { passive: false })
    const stop = s.loop((dt, _, aspect) => {
      const { spin, split, finish } = v.current
      if (spin) phase += dt * 0.58
      amount += (split / 100 - amount) * (1 - Math.exp(-dt * 8))
      barrel.color.setHex([0x292933, 0xb9bbbe, 0xba7740][finish])
      orange.color.setHex([0xfa5415, 0x077fc9, 0x211d17][finish])
      parts.forEach((part, i) => {
        part.position.z = (i - 2.5) * amount * 0.91
        part.rotation.z = (i - 2) * amount * 0.7
      })
      group.rotation.set(
        pitch + 0.14 * Math.cos(phase),
        yaw + 0.4 * Math.sin(phase),
        0.12 + 0.13 * Math.sin(phase),
      )
      s.camera.position.z = Math.max(6.45 + amount * 3.45, (6.4 + amount * 6.85) / aspect)
    })
    return () => {
      stop()
      canvas.removeEventListener('wheel', wheel)
    }
  }, [turn])
  return (
    <>
      <div className="pg-stage optics">
        <canvas ref={ref} className="pg-canvas" />
        <span className="pg-stat">SR / 50 MM &nbsp; ƒ 1.4</span>
      </div>
      <div className="pg-controls">
        <label>
          Explode <input type="range" value={split} onChange={(e) => separate(+e.target.value)} />
        </label>
        <select aria-label="Finish" value={finish} onChange={(e) => tint(+e.target.value)}>
          {['Graphite', 'Titanium', 'Bronze'].map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        <button aria-pressed={spin} onClick={() => turn(!spin)}>
          Orbit
        </button>
      </div>
    </>
  )
}

// Project two tangent vectors for each luminous 3D Gaussian onto the screen.
// Light contributions are additive so their order is immaterial.
function sculpture(index: number) {
  const knots = [
    new T.TorusKnotGeometry(0.5, 0.13, 320, 24, 2, 3),
    new T.TorusKnotGeometry(0.5, 0.09, 320, 24, 3, 5),
    new T.IcosahedronGeometry(0.73, 22),
  ]
  const surface = knots[index],
    positions = surface.attributes.position,
    normals = surface.attributes.normal
  const count = positions.count,
    plane = new T.PlaneGeometry(2, 2)
  const g = new T.InstancedBufferGeometry()
  g.setIndex(plane.index)
  g.setAttribute('position', plane.attributes.position)
  const axes = new Float32Array(count * 3),
    centres = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const n = new T.Vector3().fromBufferAttribute(normals, i)
    const p = new T.Vector3().fromBufferAttribute(positions, i)
    p.addScaledVector(n, Math.random() ** 6 * 0.09).toArray(centres, i * 3)
    n.multiplyScalar(0.4 + Math.random()).toArray(axes, i * 3)
  }
  g.setAttribute('centre', new T.InstancedBufferAttribute(centres, 3))
  g.setAttribute('axis', new T.InstancedBufferAttribute(axes, 3))
  g.instanceCount = count
  knots.forEach((k) => k.dispose())
  plane.dispose()
  const m = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    uniforms: { hue: { value: new T.Color([0xff863b, 0x3dbbff, 0xb291ff][index]) } },
    vertexShader: `
 attribute vec3 centre,axis;
 varying vec2 uv0;
 varying float light;
 void main(){
  uv0=position.xy;
  vec3 n=normalize(axis);
  vec3 t=normalize(cross(n,vec3(.01,1.,.03)));
  vec3 p=centre+t*position.x*.048*length(axis)+cross(n,t)*position.y*.018;
  vec3 normal=normalize(normalMatrix*n);
  light=.03+.28*pow(1.-abs(normal.z),2.)+.1*max(0.,dot(normal,normalize(vec3(1.,2.,1.))));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec2 uv0; varying float light; uniform vec3 hue;
 void main(){gl_FragColor=vec4(hue,3.4*light*exp(-4.*dot(uv0,uv0)));}
 `,
  })
  const o = new T.Mesh(g, m)
  o.frustumCulled = false
  return o
}

export function Museum() {
  const ref = useRef<HTMLCanvasElement>(null),
    session = useRef<() => void>()
  const [index, visit] = useState(0),
    [xr, enable] = useState(''),
    [play, run] = usePlaying()
  const v = useRef({ index, play })
  v.current = { index, play }
  useEffect(() => {
    const canvas = ref.current!,
      s = studio(canvas, 'museum')
    if (!s) return
    const { scene, camera, renderer } = s
    renderer.xr.enabled = true
    camera.fov = 51
    let alive = true
    const base = new T.Group()
    scene.add(base)
    base.add(camera)
    navigator.xr
      ?.isSessionSupported('immersive-vr')
      .then((ok) => {
        if (ok && alive) enable('Enter VR')
      })
      .catch(() => {})
    session.current = async () => {
      try {
        const existing = renderer.xr.getSession()
        if (existing) {
          await existing.end()
          return
        }
        const vr = await navigator.xr!.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] })
        vr.addEventListener('end', () => {
          if (alive) enable('Enter VR')
        })
        await renderer.xr.setSession(vr)
        enable('Exit VR')
      } catch {
        enable('Retry VR')
      }
    }
    const wall = metal(0x1a1b20, 0.59, 0.1),
      rim = metal(0x63636a),
      light = new T.MeshBasicMaterial({ color: 0xfff7ec })
    function block(m: T.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
      return mesh(scene, new T.BoxGeometry(w, h, d), m, x, y, z)
    }
    block(wall, 32, 0.25, 23, 0, -0.125, 3)
    block(wall, 32, 0.25, 23, 0, 5.1, 3)
    for (const i of [-1, 1]) {
      block(wall, 32, 6, 0.2, 0, 2, i * 8)
      block(wall, 0.2, 6, 16, i * 11, 2, 0)
    }
    for (let i = -10; i <= 10; i++) {
      block(wall, 0.89, 5, 0.4, i, 2, -3)
      block(i % 3 ? rim : light, 0.025, 4, 0.04, i + 0.5, 2.6, -3)
      block(rim, 0.009, 0.01, 16, i, 0, 0)
    }
    const art = [-4, 0, 4].map((x, i) => {
      const o = sculpture(i)
      o.position.set(x, 1.91, 0)
      scene.add(o)
      mesh(scene, new T.CylinderGeometry(0.91, 0.93, 0.74, 96), wall, x, 0.37)
      mesh(scene, new T.CylinderGeometry(0.915, 0.915, 0.025, 96), light, x, 0.725)
      mesh(scene, new T.CylinderGeometry(0.885, 0.885, 0.04, 96), rim, x, 0.755)
      mesh(scene, new T.TorusGeometry(1.06, 0.022, 8, 120), light, x, 4.42).rotation.x = Math.PI / 2
      const lamp = new T.PointLight([0xff6725, 0x249cff, 0xa566ff][i], 13, 7)
      lamp.position.copy(o.position)
      scene.add(lamp)
      return o
    })
    scene.environmentIntensity = 0.45
    scene.fog = new T.FogExp2(0x17141a, 0.073)
    let yaw = 0,
      pitch = 0,
      last = -1
    drag(canvas, (dx, dy) => {
      yaw += dx * 3
      pitch = clamp(pitch + dy * 2, -1.25, 1.25)
    })
    base.position.x = -4
    const stop = s.loop((dt, t, aspect) => {
      const { index, play } = v.current
      if (last !== index) {
        yaw = pitch = 0
        last = index
      }
      base.position.x += ((index - 1) * 4 - base.position.x) * (1 - Math.exp(-4 * dt))
      base.position.z = 3.5 / Math.min(1, aspect * 1.45)
      if (!renderer.xr.isPresenting) {
        camera.position.set(0, 1.62, 0)
        camera.rotation.set(0.052 + pitch, yaw, 0, 'YXZ')
      }
      if (play) art.forEach((o, i) => o.rotation.set(0.52 * Math.sin(t * 0.4 + i), t * 0.35 + i, 0.3))
    })
    return () => {
      alive = false
      void renderer.xr.getSession()?.end()
      stop()
    }
  }, [])
  return (
    <>
      <div className="pg-stage">
        <canvas ref={ref} className="pg-canvas" />
        <span className="pg-stat">GALLERY 01 / ADDITIVE SPLATS</span>
      </div>
      <div className="pg-controls">
        {['Ember', 'Tidal', 'Iris'].map((n, i) => (
          <button key={n} aria-pressed={i === index} onClick={() => visit(i)}>
            {n}
          </button>
        ))}
        <button onClick={() => run(!play)}>{play ? 'Pause' : 'Play'}</button>
        {xr && <button onClick={() => session.current?.()}>{xr}</button>}
      </div>
    </>
  )
}
