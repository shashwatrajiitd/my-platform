import * as T from 'three'
import { useState, useRef, useEffect } from 'react'
import { Controls, type ChapterProps } from './shared'
import { chapterScene, clamp, smooth } from './chaosStage'
import { computeField, type FieldSolver } from './chaosCompute'
import { growthKernel, growthGLSL, width, height, presets, seedField } from './emergenceField'
import { surfaceVertex, surfaceFragment } from './emergenceMaterial'

const surfaces = ['Plane', 'Sphere', 'Torus']
function buildSurface(index: number) {
  const g = new T.PlaneGeometry(4, 2, width, height)
  if (index === 0) return g
  const { uv, position, normal } = g.attributes
  for (let i = 0; i < uv.count; i++) {
    const a = (uv.getX(i) - 0.5) * 2 * Math.PI,
      b = (uv.getY(i) - 0.5) * Math.PI * (index === 1 ? 1 : 2)
    const sin = Math.sin(a),
      cos = Math.cos(a),
      r = Math.cos(b),
      z = Math.sin(b)
    if (index === 1) {
      position.setXYZ(i, sin * r, z, cos * r)
      normal.setXYZ(i, sin * r, z, cos * r)
    } else {
      position.setXYZ(i, (0.77 + 0.335 * r) * cos, (0.77 + 0.335 * r) * sin, 0.335 * z)
      normal.setXYZ(i, r * cos, r * sin, z)
    }
  }
  return g
}

function parameters(preset: number) {
  const [, feed, kill] = presets[preset]
  return { preset, feed, kill, du: 1, dv: 0.5 }
}
type Live = ChapterProps &
  ReturnType<typeof parameters> & {
    surface: number
    brush: number
    relief: number
    motion: boolean
    rotate: boolean
    speed: number
    seed: number
    single: boolean
  }

function setup(canvas: HTMLCanvasElement, caption: HTMLSpanElement, live: () => Live) {
  const stage = chapterScene(canvas)
  if (!stage) {
    caption.textContent = 'This scene requires WebGL 2.'
    return
  }
  const { renderer, scene, camera, reduced, gl } = stage
  const support = !!gl.getExtension('EXT_color_buffer_float')
  const smoothing = gl.getExtension('OES_texture_float_linear') ? T.LinearFilter : T.NearestFilter
  const options = {
    format: T.RGFormat,
    type: T.FloatType,
    minFilter: smoothing,
    magFilter: smoothing,
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
    depthBuffer: false,
  }
  const targets = [0, 1].map(() => new T.WebGLRenderTarget(width, height, options))
  const data = new T.DataTexture(new Float32Array(width * height * 2), width, height, T.RGFormat, T.FloatType)
  Object.assign(data, {
    minFilter: smoothing,
    magFilter: smoothing,
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
  })
  let current: T.Texture = data
  const uniforms = {
    field: { value: current as T.Texture },
    surface: { value: 1 },
    pixel: { value: new T.Vector2(1 / width, 1 / height) },
    wrap: { value: 1 },
    appear: { value: 1 },
    relief: { value: 0.09 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: surfaceVertex,
    fragmentShader: surfaceFragment,
    side: T.DoubleSide,
  })
  const shell = new T.Mesh(buildSurface(1), material)
  shell.frustumCulled = false
  scene.add(shell)
  const pass = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const sim = {
    prev: { value: data as T.Texture },
    rates: { value: new T.Vector4() },
    setup: { value: new T.Vector4() },
    brush: { value: new T.Vector3() },
  }
  const screen = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: sim,
      vertexShader: 'void main(){gl_Position=vec4(position,1.);}',
      fragmentShader: growthGLSL,
      depthTest: false,
      depthWrite: false,
    }),
  )
  pass.add(screen)

  let solver: FieldSolver | undefined,
    ready = false,
    busy = false,
    disposed = false,
    epoch = 0
  const fallback = () => {
    solver = undefined
    ready = true
    busy = false
  }
  const timer = setTimeout(fallback, 1300)
  void computeField(growthKernel, width * height * 8, [width / 8, height / 8], fallback)
    .then((gpu) => {
      clearTimeout(timer)
      if (disposed || ready) {
        gpu?.dispose()
        return
      }
      solver = gpu
      ready = true
    })
    .catch(fallback)
  const params = new Float32Array(12)
  let yaw = 0,
    pitch = 0,
    px = 0,
    py = 0,
    dragging = false,
    turn = 0
  let dab: T.Vector2 | undefined, cursor: PointerEvent | undefined
  const ray = new T.Raycaster()
  function paint(e: PointerEvent) {
    const b = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2((2 * (e.clientX - b.left)) / b.width - 1, 1 - (2 * (e.clientY - b.top)) / b.height),
      camera,
    )
    dab = ray.intersectObject(shell, false)[0]?.uv
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    dragging = true
    px = e.clientX
    py = e.clientY
    if (live().mode !== 'explore' || !live().rotate) cursor = e
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    if (live().mode === 'explore' && live().rotate) {
      yaw += (e.clientX - px) * 0.011
      pitch += (e.clientY - py) * 0.011
      px = e.clientX
      py = e.clientY
    } else cursor = e
  }
  canvas.onpointercancel = canvas.onpointerup = () => {
    dragging = false
  }

  let surface = 1,
    key = '',
    clock = 0,
    steps = 0,
    carry = 0,
    length = 0,
    last = -1,
    started = false,
    seeds = 0
  function upload(next: Float32Array) {
    data.image.data.set(next)
    data.needsUpdate = true
    current = data
  }
  function advance(count: number) {
    const marker = epoch
    if (solver) {
      busy = true
      solver.step(data.image.data as Float32Array, params, count, (next) => {
        busy = false
        if (!disposed && marker === epoch) {
          upload(next)
          steps += count
        }
      })
    } else if (support) {
      sim.rates.value.fromArray(params)
      sim.setup.value.fromArray(params, 4)
      sim.brush.value.fromArray(params, 8)
      for (let i = 0; i < count; i++) {
        const dest = targets[0].texture === current ? targets[1] : targets[0]
        sim.prev.value = current
        renderer.setRenderTarget(dest)
        renderer.render(pass, ortho)
        current = dest.texture
      }
      renderer.setRenderTarget(null)
      steps += count
    }
  }

  stage.animate((dt, aspect) => {
    const ui = live(),
      exploring = ui.mode === 'explore',
      film = ui.mode === 'experience' && !reduced
    const preset = exploring ? ui.preset : ui.mode === 'understand' ? 4 : 3
    const { du, dv, feed, kill } = exploring ? ui : parameters(preset)
    const resetKey = [ui.mode, preset, ui.seed].join('/')
    if (key !== resetKey) {
      key = resetKey
      epoch++
      steps = clock = turn = carry = length = pitch = yaw = 0
      last = -1
      started = false
      seeds = 0
      dab = undefined
      upload(seedField(film || (exploring && ui.single), preset))
    }
    const next = exploring ? ui.surface : ui.mode === 'understand' ? 0 : 1
    if (surface !== next) {
      shell.geometry.dispose()
      shell.geometry = buildSurface(next)
      surface = next
      turn = pitch = yaw = 0
      last = -1
    }
    if (!ui.paused && ready) {
      clock += dt
      if (!dragging && surface !== 0 && (!exploring || ui.motion))
        turn += dt * 0.16 * (film ? smooth((clock - 6) / 4) : 1)
    }
    const wrap = film ? smooth((clock - 4.5) / 3.8) : 1
    const appearance = film ? smooth(clock / 0.7) : 1
    const single = film || (exploring && ui.single)
    // Introduce small islands of reagent around the first disturbed patch as the
    // plane closes into a sphere. Only the field equations grow their contours.
    if (film && !ui.paused && !busy && !dab && seeds < 53 && clock > 1.85 + 0.073 * seeds) {
      const a = seeds * 2.399963,
        r = Math.sqrt(1 + seeds) / 7.35
      dab = new T.Vector2(0.5 + 0.46 * r * Math.cos(a), 0.5 + 0.45 * r * Math.sin(a))
      seeds++
    }
    if (ready && !busy && cursor) {
      paint(cursor)
      cursor = undefined
    }
    if (ready && !busy && ui.paused && !film && !started && !single && !dab) {
      params.set([feed, kill, du, dv, surface, 0.95, 0, 0, -1, -1, ui.brush, 0])
      advance(112)
      started = true
    }
    if (ready && !busy && (!ui.paused || dab)) {
      const hz = (single ? 310 : 235) * (exploring ? ui.speed : 1)
      carry += ui.paused ? 0 : dt * hz
      let count = Math.min(16, Math.floor(carry))
      carry -= count
      if (dab) count = Math.max(count, 1)
      if (count > 0) {
        params.set([
          feed,
          kill,
          du,
          dv,
          surface,
          ui.paused ? 0 : 0.95,
          0,
          0,
          dab?.x ?? -1,
          dab?.y ?? -1,
          ui.brush,
          0,
        ])
        advance(count)
        dab = undefined
        started = true
      }
    }
    uniforms.field.value = current
    uniforms.wrap.value = wrap
    uniforms.appear.value = appearance
    uniforms.surface.value = surface
    uniforms.relief.value = exploring ? ui.relief : 0.115
    const angle = surface === 2 ? 0.53 : 0
    shell.rotation.set(
      pitch + angle + (surface === 0 ? 0 : 0.14 * Math.sin(turn)),
      yaw + (surface === 2 ? 0.77 * Math.sin(turn) : turn) * wrap,
      0,
      'YXZ',
    )
    const flat = film ? 2.6 : 3.5 / Math.min(1, aspect * 0.55)
    const round = 4.21 / Math.min(1, aspect)
    camera.position.z = surface === 0 ? flat : flat + (round - flat) * wrap
    if (last < 0 || clock - last > 0.25 || (length !== steps && ui.paused)) {
      last = clock
      length = steps
      const stage = film
        ? clock < 0.8
          ? 'A disturbance'
          : wrap < 0.01
            ? 'Growth'
            : wrap < 1
              ? 'Folding onto a sphere'
              : 'Living surface'
        : presets[preset][0]
      caption.textContent =
        !solver && ready && !support
          ? 'This simulation requires floating-point framebuffers or WebGPU.'
          : !started && !ready
            ? 'Preparing simulation…'
            : stage + ' · ' + steps.toLocaleString('en-US') + ' steps · ' + (solver ? 'WebGPU' : 'WebGL')
    }
  })
  return () => {
    disposed = true
    clearTimeout(timer)
    solver?.dispose()
    data.dispose()
    targets.forEach((t) => t.dispose())
    screen.geometry.dispose()
    screen.material.dispose()
    stage.dispose()
  }
}

export default function Emergence({ mode, paused }: ChapterProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLSpanElement>(null)
  const [params, tune] = useState(parameters(2)),
    [surface, setSurface] = useState(1)
  const [brush, resize] = useState(5),
    [relief, raise] = useState(0.115),
    [motion, spin] = useState(true)
  const [speed, pace] = useState(1),
    [rotate, tool] = useState(false),
    [seed, reset] = useState(0),
    [single, isolate] = useState(false)
  const ui = { mode, paused, ...params, surface, brush, relief, motion, speed, rotate, seed, single }
  const live = useRef(ui)
  live.current = ui
  useEffect(() => setup(canvas.current!, caption.current!, () => live.current), [])
  const sliders: [string, 'feed' | 'kill' | 'du' | 'dv', number, number, number][] = [
    ['Feed F', 'feed', 0.006, 0.085, 0.0001],
    ['Kill k', 'kill', 0.035, 0.075, 0.0001],
    ['Diffusion U', 'du', 0.2, 1.3, 0.01],
    ['Diffusion V', 'dv', 0.1, 1, 0.01],
  ]
  return (
    <>
      <canvas
        ref={canvas}
        className="math-canvas"
        style={{ cursor: mode === 'explore' && rotate ? 'grab' : 'crosshair' }}
        aria-label="Reaction and diffusion across a living surface. Drag to seed growth."
      />
      <div className="math-caption">
        <span ref={caption} />
      </div>
      {mode === 'explore' && (
        <Controls>
          <label>
            Pattern
            <select
              value={params.preset}
              onChange={(e) => {
                isolate(false)
                tune(parameters(+e.target.value))
              }}
            >
              {presets.map(([n], i) => (
                <option value={i} key={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <div className="math-row">
            {surfaces.map((n, i) => (
              <button key={n} aria-pressed={surface === i} onClick={() => setSurface(i)}>
                {n}
              </button>
            ))}
          </div>
          <div className="math-row">
            <button aria-pressed={!rotate} onClick={() => tool(false)}>
              Paint
            </button>
            <button aria-pressed={rotate} onClick={() => tool(true)}>
              Rotate
            </button>
            <button aria-pressed={motion} onClick={() => spin(!motion)}>
              Orbit
            </button>
          </div>
          {!rotate && (
            <label>
              Brush radius · {brush}
              <input type="range" min="2" max="16" value={brush} onChange={(e) => resize(+e.target.value)} />
            </label>
          )}
          {sliders.map(([title, k, min, max, step]) => (
            <label key={k}>
              {title} · {params[k].toFixed(step < 0.01 ? 4 : 2)}
              <input
                aria-label={title}
                type="range"
                min={min}
                max={max}
                step={step}
                value={params[k]}
                onChange={(e) => tune({ ...params, [k]: +e.target.value })}
              />
            </label>
          ))}
          <label>
            Relief · {Math.round(1000 * relief)}
            <input
              type="range"
              min="0"
              max=".21"
              step=".005"
              value={relief}
              onChange={(e) => raise(+e.target.value)}
            />
          </label>
          <label>
            Speed · {speed.toFixed(1)}×
            <input
              type="range"
              min=".1"
              max="3"
              step=".1"
              value={speed}
              onChange={(e) => pace(+e.target.value)}
            />
          </label>
          <div className="math-row">
            <button
              onClick={() => {
                isolate(true)
                reset((s) => s + 1)
              }}
            >
              Single seed
            </button>
            <button
              onClick={() => {
                isolate(false)
                tune(parameters(params.preset))
                reset((s) => s + 1)
              }}
            >
              Reset pattern
            </button>
          </div>
        </Controls>
      )}
    </>
  )
}
