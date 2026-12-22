import { useState, useRef, useEffect } from 'react'
import * as T from 'three'
import { Controls, type ChapterProps } from './shared'
import { chapterScene, smooth } from './chaosStage'
import { systems, rk4, orbitKernel, type Point3 } from './chaosMath'
import { computeField, type FieldSolver } from './chaosCompute'

const particles = 2048,
  frames = 52,
  tail = 1900
const defaults = (index = 0) => ({
  index,
  p: systems[index].params.map((row) => row[1]),
  x: systems[index].start[0],
  power: -5,
})
type Seed = ReturnType<typeof defaults>
const valid = (p: Point3) => Math.max(Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2])) < 250

// Seed the cloud along a numerically integrated orbit. Prefill history so a
// paused scene stays inspectable from every angle, including after a reset.
function seedCloud({ index, p }: Seed, history: Float32Array) {
  const s = systems[index]
  const min = new T.Vector3(500, 500, 500),
    max = new T.Vector3(-500, -500, -500)
  let q = s.start
  const stride = 18,
    path: Point3[] = []
  const strideTime = Math.max(1, Math.round(s.rate / (60 * s.step)))
  for (let i = 0; i < particles * stride + frames * strideTime + 1200; i++) {
    q = rk4(s, p, q)
    if (!valid(q)) return null
    if (i >= 1200) path.push(q)
  }
  for (let j = 0; j < particles; j++) {
    for (let k = 0; k < frames; k++) {
      const a = path[stride * j + strideTime * k],
        offset = (j + k * particles) * 4
      history.set(a, offset)
      history[offset + 3] = 1
    }
    const pt = new T.Vector3(...path[stride * j])
    min.min(pt)
    max.max(pt)
  }
  const center = max.clone().lerp(min, 0.5)
  const half = max.clone().sub(min).multiplyScalar(0.5)
  const radius = Math.max(half.x, half.y, half.z, 0.12)
  return { center, radius }
}

const vertex = `
uniform sampler2D history;
uniform vec3 origin;
uniform float radius, exposure, spread, extent, dotSize;
uniform int row;
varying vec3 pigment;
void main(){
  int i=gl_VertexID;
  int age=0;
  #ifndef SPARK
    int n=i/2;
    age=n/${particles} + i%2;
    i=n%${particles};
  #endif
  int y=(row+${frames}-age)%${frames};
  vec3 q=(texelFetch(history,ivec2(i,y),0).xyz-origin)/radius;
  float a=float(age)/max(1.0,extent);
  float t=fract(sin(float(i+27)*82.68)*3947.123);
  float mixRatio=smoothstep(-0.22,0.22,q.x+0.31*q.z+(t-.5)*.25);
  vec3 cyan=vec3(.083,.69,1.);
  vec3 gold=vec3(1.,.25,.049);
  pigment=mix(cyan,gold,mixRatio);
  vec4 mv=modelViewMatrix*vec4(q,1.);
  float front=smoothstep(-4.9,-2.55,mv.z);
  #ifdef SPARK
    gl_PointSize=dotSize*(.25+.92*t*t)*(.78+.5*front);
    pigment*=.45+.60*t;
  #else
    pigment*=mix(.022,.115,t*t)*pow(1.-clamp(a,0.,1.),1.32)*spread*(.82+front*.84);
  #endif
  pigment*=exposure;
  gl_Position=projectionMatrix*mv;
}
`
const fragment = `
varying vec3 pigment;
void main(){
  vec3 light=pigment;
  #ifdef SPARK
    vec2 d=gl_PointCoord-.5;
    float r=dot(d,d);
    light*=exp(-r*70.)+.22*exp(-r*13.);
  #endif
  gl_FragColor=vec4(light,1.);
}`

const classic = defaults()
type Live = ChapterProps & {
  seed: Seed
  speed: number
  length: number
  compare: boolean
  orbit: boolean
  zoom: number
  reset: number
}
function mount(canvas: HTMLCanvasElement, caption: HTMLSpanElement, live: () => Live) {
  const stage = chapterScene(canvas)
  if (!stage) {
    caption.textContent = 'This scene requires WebGL 2.'
    return
  }
  const { scene, camera, reduced, renderer } = stage
  let seed = classic,
    s = systems[seed.index]
  const history = new Float32Array(particles * frames * 4)
  const bounds = seedCloud(seed, history)
  if (!bounds) {
    caption.textContent = 'The orbit escaped. Reduce the parameters or reset the system.'
    stage.dispose()
    return
  }
  const { center } = bounds
  let radius = bounds.radius
  const texture = new T.DataTexture(history, particles, frames, T.RGBAFormat, T.FloatType)
  texture.needsUpdate = true
  renderer.initTexture(texture)
  const source = () => history.subarray(row * particles * 4, (row + 1) * particles * 4)
  let row = frames - 1,
    solver: FieldSolver | undefined,
    closed = false,
    busy = false
  const cfg = new Float32Array(8)
  cfg.set(seed.p)
  cfg[3] = s.step
  cfg[4] = seed.index
  void computeField(orbitKernel, particles * 16, [particles / 64, 1], () => {
    solver = undefined
    busy = false
  })
    .then((gpu) => {
      if (closed) gpu?.dispose()
      else solver = gpu
    })
    .catch(() => {})
  const orbit = new T.Group(),
    root = new T.Group()
  root.add(orbit)
  scene.add(root)
  orbit.rotation.set(...s.view)
  const uniforms = {
    history: { value: texture },
    origin: { value: center },
    radius: { value: radius },
    row: { value: row },
    exposure: { value: 0 },
    spread: { value: 1 },
    extent: { value: frames },
    dotSize: { value: 10 },
  }
  const additive = { transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false }
  const material = (points: boolean) =>
    new T.ShaderMaterial({
      ...additive,
      uniforms,
      defines: points ? { SPARK: 1 } : {},
      vertexShader: vertex,
      fragmentShader: fragment,
    })
  const strands = new T.LineSegments(new T.BufferGeometry(), material(false))
  const sparks = new T.Points(new T.BufferGeometry(), material(true))
  // Vertex IDs address samples in a ring texture, so no static vertex data is required.
  strands.geometry.setDrawRange(0, (frames - 1) * particles * 2)
  sparks.geometry.setDrawRange(0, particles)
  sparks.frustumCulled = strands.frustumCulled = false
  orbit.add(strands, sparks)
  const pair = [0x34faff, 0xff7626].map((color, i) => {
    const line = new T.BufferGeometry()
    const position = new T.BufferAttribute(new Float32Array(tail * 3), 3)
    const brightness = new Float32Array(tail * 3)
    for (let k = 0; k < tail; k++) brightness.fill(Math.pow(1 - k / tail, 1.65), k * 3, k * 3 + 3)
    line.setAttribute('position', position)
    line.setAttribute('color', new T.BufferAttribute(brightness, 3))
    const path = new T.Line(line, new T.LineBasicMaterial({ ...additive, color, vertexColors: true }))
    const glow = new T.Points(
      new T.BufferGeometry(),
      new T.ShaderMaterial({
        ...additive,
        uniforms: { tint: { value: new T.Color(color) }, size: { value: 60 } },
        vertexShader:
          'uniform float size;void main(){gl_PointSize=size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'uniform vec3 tint;void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p);gl_FragColor=vec4(tint*(2.*exp(-r*240.)+.48*exp(-r*33.)+.1*exp(-r*8.)),1.);}',
      }),
    )
    glow.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3))
    path.frustumCulled = glow.frustumCulled = false
    orbit.add(path, glow)
    const initial: Point3 = [seed.x + i * Math.pow(10, seed.power), s.start[1], s.start[2]]
    return { initial, q: initial, position, path, glow, points: [] as Point3[] }
  })
  let yaw = 0,
    pitch = 0,
    px = 0,
    py = 0,
    turn = 0
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    px = e.clientX
    py = e.clientY
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    yaw += (e.clientX - px) * 0.009
    pitch += (e.clientY - py) * 0.009
    px = e.clientX
    py = e.clientY
  }
  const scratch = new Float32Array(particles * 4)
  function stepCloud(n: number) {
    const a = source(),
      snapshot = seed
    function commit(next: Float32Array) {
      busy = false
      if (closed || live().paused || snapshot !== seed) return
      row = (row + 1) % frames
      const target = source()
      target.set(next)
      for (let k = 0; k < particles * 4; k += 4) {
        if (!(Math.abs(target[k]) + Math.abs(target[k + 1]) + Math.abs(target[k + 2]) < 750)) {
          target.set(s.start, k)
        }
      }
      // Three uses component offsets for an update range.
      texture.addUpdateRange(row * particles * 4, particles * 4)
      texture.needsUpdate = true
      uniforms.row.value = row
    }
    if (solver) {
      busy = true
      cfg[5] = n
      solver.step(a, cfg, 1, commit)
    } else {
      for (let j = 0; j < particles * 4; j += 4) {
        let q: Point3 = [a[j], a[j + 1], a[j + 2]]
        for (let k = 0; k < n; k++) q = rk4(s, seed.p, q)
        scratch.set(q, j)
      }
      commit(scratch)
    }
  }
  let validField = true,
    previous = '',
    clock = 0,
    elapsed = 0,
    steps = 0,
    cloudSteps = 0,
    lastCaption = -1,
    unstable = false
  stage.animate((dt, aspect) => {
    const { mode, paused, speed, length, compare, orbit: auto, zoom, reset } = live()
    const next = mode === 'explore' ? live().seed : classic
    if (seed !== next) {
      const rebuild = next.p !== seed.p
      seed = next
      s = systems[seed.index]
      if (rebuild) {
        const nextBounds = seedCloud(seed, history)
        validField = !!nextBounds
        if (nextBounds) {
          center.copy(nextBounds.center)
          radius = uniforms.radius.value = nextBounds.radius
          row = uniforms.row.value = frames - 1
          texture.clearUpdateRanges()
          texture.needsUpdate = true
          renderer.initTexture(texture)
          orbit.rotation.set(...s.view)
          cfg.fill(0)
          cfg.set(seed.p)
          cfg[3] = s.step
          cfg[4] = seed.index
        }
      }
      pair.forEach((o, i) => (o.initial = [seed.x + i * Math.pow(10, seed.power), s.start[1], s.start[2]]))
      previous = ''
    }
    root.visible = validField
    if (!validField) {
      caption.textContent = 'The orbit escaped. Reduce the parameters or reset the system.'
      return
    }
    const film = mode === 'experience' && !reduced
    const showPair = mode === 'understand' || (mode === 'explore' && compare)
    const key = [mode, showPair, reset].join()
    if (previous !== key) {
      previous = key
      yaw = pitch = turn = clock = steps = elapsed = cloudSteps = 0
      lastCaption = -1
      unstable = false
      for (const p of pair) {
        p.q = p.initial
        p.points = []
      }
    }
    if (!paused) {
      clock += dt
      if ((!reduced || mode === 'explore') && (mode !== 'explore' || auto))
        turn += dt * (film ? 0.125 * smooth((clock - 5) / 6) : 0.105)
    }
    const brightness = showPair ? 0 : film ? smooth((clock - 7) / 3.5) : 1
    const focus = showPair || brightness < 1
    const rate = mode === 'explore' ? speed : 1
    if (focus) {
      if (!paused) steps += (dt * s.rate * rate * (film ? 2 : 1)) / s.step
      const count = Math.floor(steps)
      steps -= count
      if (!unstable) {
        for (const p of pair) {
          if (!p.points.length) p.points.push(p.q)
          for (let k = 0; k < count; k++) {
            const next = rk4(s, seed.p, p.q)
            if (!valid(next)) {
              unstable = true
              break
            }
            p.q = next
            p.points.push(p.q)
          }
          if (p.points.length > tail) p.points.splice(0, p.points.length - tail)
        }
        elapsed += count * s.step
      }
    }
    if (brightness > 0 && !paused) {
      cloudSteps += (dt * s.rate * rate) / s.step
      if (cloudSteps >= 1 && !busy) {
        const n = Math.min(22, Math.floor(cloudSteps))
        cloudSteps -= n
        stepCloud(n)
      }
    }
    uniforms.exposure.value = brightness
    const persistence = mode === 'explore' ? length : 76
    const extent = Math.max(3, Math.round(((frames - 1) * persistence) / 100))
    uniforms.extent.value = extent
    uniforms.spread.value = 2.05 * Math.sqrt(34 / extent)
    uniforms.dotSize.value = renderer.getPixelRatio() * 9
    sparks.visible = strands.visible = brightness > 0
    strands.geometry.setDrawRange(0, extent * particles * 2)
    for (const p of pair) {
      p.glow.visible = p.path.visible = focus
      if (!focus) continue
      const n = Math.min(p.points.length, Math.round((tail * persistence) / 100))
      for (let k = 0; k < n; k++) {
        const a = p.points[p.points.length - 1 - k]
        p.position.setXYZ(
          k,
          (a[0] - center.x) / radius,
          (a[1] - center.y) / radius,
          (a[2] - center.z) / radius,
        )
      }
      p.position.needsUpdate = true
      p.path.geometry.setDrawRange(0, n)
      p.path.material.opacity = 1 - brightness
      const head = p.glow.geometry.attributes.position
      head.setXYZ(0, p.position.getX(0), p.position.getY(0), p.position.getZ(0))
      head.needsUpdate = true
      p.glow.material.uniforms.size.value = renderer.getPixelRatio() * (film ? 78 : 58) * (1 - brightness)
    }
    const scale = mode === 'explore' ? zoom : film ? 1.11 - 0.1 * smooth(clock / 8) : 0.94
    camera.position.z = (seed.index === 0 ? 4.32 : 4.67) / (scale * Math.min(aspect, 1))
    root.rotation.set(
      pitch + 0.11 * Math.sin(turn),
      yaw + turn - (seed.index === 0 ? (film ? 1.13 : 0.72) : 0),
      0,
      'YXZ',
    )
    if (clock - lastCaption > 0.09) {
      lastCaption = clock
      const [a, b] = pair.map((p) => p.q)
      const diff = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
      caption.textContent = focus
        ? unstable
          ? 'The initial pair escaped the bounded orbit. Try a smaller displacement.'
          : (brightness > 0
              ? 'The attractor emerges'
              : diff > 0.1
                ? 'Paths diverge'
                : 'A nearly identical start') +
            ' · Δ ' +
            diff.toExponential(2) +
            ' · t ' +
            elapsed.toFixed(2)
        : s.name + ' · 2,048 particles · RK4' + (solver ? ' · WebGPU' : '')
    }
  })
  return () => {
    closed = true
    solver?.dispose()
    texture.dispose()
    stage.dispose()
  }
}

export default function Chaos({ mode, paused }: ChapterProps) {
  const ref = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLSpanElement>(null)
  const [seed, reseed] = useState(defaults(0)),
    [speed, pace] = useState(1),
    [length, trail] = useState(76),
    [compare, pair] = useState(false),
    [orbit, spin] = useState(true),
    [zoom, scale] = useState(1),
    [reset, replay] = useState(0)
  const ui = { mode, paused, seed, speed, length, compare, orbit, zoom, reset }
  const live = useRef<Live>(ui)
  live.current = ui
  useEffect(() => mount(ref.current!, caption.current!, () => live.current), [])
  const s = systems[seed.index]
  function select(index: number) {
    reseed(defaults(index))
    scale(1)
    pace(1)
    trail(76)
  }
  return (
    <>
      <canvas
        className="math-canvas"
        aria-label="Two sensitive orbits and a rotating cloud of trajectories. Drag to rotate."
        ref={ref}
      />
      <div className="math-caption">
        <span ref={caption} />
      </div>
      {mode === 'explore' && (
        <Controls>
          <label>
            Attractor
            <select value={seed.index} onChange={(e) => select(+e.target.value)}>
              {systems.map((system, i) => (
                <option key={system.name} value={i}>
                  {system.name}
                </option>
              ))}
            </select>
          </label>
          <div className="math-row">
            <button aria-pressed={!compare} onClick={() => pair(false)}>
              Particle field
            </button>
            <button aria-pressed={compare} onClick={() => pair(true)}>
              Compare pair
            </button>
          </div>
          {s.params.map(([id, , min, max, step], i) => (
            <label key={id}>
              {id} · {+seed.p[i].toFixed(6)}
              <input
                aria-label={id}
                type="range"
                min={min}
                max={max}
                step={step}
                value={seed.p[i]}
                onChange={(e) =>
                  reseed({ ...seed, p: seed.p.map((v, k) => (i === k ? +e.target.value : v)) })
                }
              />
            </label>
          ))}
          {compare && (
            <>
              <label>
                Initial x · {seed.x.toFixed(2)}
                <input
                  type="range"
                  min={s.start[0] - 0.4}
                  max={s.start[0] + 0.4}
                  step=".01"
                  value={seed.x}
                  onChange={(e) => reseed({ ...seed, x: +e.target.value })}
                />
              </label>
              <label>
                Separation · {(10 ** seed.power).toExponential()}
                <input
                  type="range"
                  min={-9}
                  max={-1}
                  value={seed.power}
                  onChange={(e) => reseed({ ...seed, power: +e.target.value })}
                />
              </label>
              <button onClick={() => replay((x) => x + 1)}>Restart pair</button>
            </>
          )}
          <label>
            Speed · {speed.toFixed(1)}×
            <input
              type="range"
              min=".1"
              max="4"
              step=".1"
              value={speed}
              onChange={(e) => pace(+e.target.value)}
            />
          </label>
          <label>
            Trails · {length}%
            <input type="range" min="5" max="100" value={length} onChange={(e) => trail(+e.target.value)} />
          </label>
          <label>
            Zoom · {zoom.toFixed(2)}×
            <input
              type="range"
              min=".5"
              max="2.5"
              step=".05"
              value={zoom}
              onChange={(e) => scale(+e.target.value)}
            />
          </label>
          <div className="math-row">
            <button aria-pressed={orbit} onClick={() => spin(!orbit)}>
              Auto orbit
            </button>
            <button
              onClick={() => {
                select(seed.index)
                pair(false)
                spin(true)
              }}
            >
              Reset
            </button>
          </div>
        </Controls>
      )}
    </>
  )
}
