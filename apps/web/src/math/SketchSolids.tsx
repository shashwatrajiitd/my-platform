'use client'

import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useEffect, useRef, useState } from 'react'
import { Controls } from './shared'
import { buildSolid, knots, type Parameters } from './solidsArt'

const defaults: Parameters = {
  film: false,
  period: 1.44,
  neck: 0.71,
  knot: 0,
  thickness: 0.125,
  degree: 5,
  order: 3,
  angle: 74,
  length: 16,
}

// Draw a point sample of the same parameterized surfaces on a 2D canvas when
// WebGL 2 is unavailable, keeping all the shape controls and rotation active.
function points(ctx: CanvasRenderingContext2D, group: T.Group) {
  const c = ctx.canvas,
    w = c.clientWidth,
    h = c.clientHeight
  const dpi = Math.min(devicePixelRatio, 1.6)
  if (c.width !== Math.round(w * dpi) || c.height !== Math.round(h * dpi)) {
    c.width = Math.round(w * dpi)
    c.height = Math.round(h * dpi)
  }
  ctx.setTransform(dpi, 0, 0, dpi, w / 2, h / 2)
  ctx.clearRect(-w / 2, -h / 2, w, h)
  const scale = Math.min(w, h) * 0.253
  group.updateMatrixWorld()
  const spot = new T.Vector3(),
    color = new T.Color()
  group.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || !obj.visible) return
    const pos = obj.geometry.attributes.position,
      colors = obj.geometry.attributes.color
    const limit = Math.min(pos.count, obj.geometry.drawRange.count)
    const step = Math.max(1, Math.floor(limit / 11500))
    for (let i = 0; i < limit; i += step) {
      spot.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld)
      if (colors) color.fromBufferAttribute(colors, i)
      else color.copy(obj.material.color)
      const f = scale / (1 - spot.z * 0.08)
      ctx.globalAlpha = Math.max(0.11, Math.min(0.86, 0.49 + spot.z * 0.23))
      ctx.fillStyle = color.getStyle()
      ctx.fillRect(spot.x * f, -spot.y * f, 1.7, 1.7)
    }
  })
  ctx.globalAlpha = 1
}

export default function SketchSolids({ id, paused }: { id: number; paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [params, update] = useState(defaults)
  const [cpu, fallback] = useState(false)
  const latest = useRef({ paused, params })
  latest.current = { paused, params }
  useEffect(() => {
    const c = ref.current!
    const gl = cpu ? null : c.getContext('webgl2', { alpha: true, antialias: true })
    if (!cpu && !gl) {
      fallback(true)
      return
    }
    const ctx = cpu ? c.getContext('2d') : null
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(36, 1, 0.03, 100)
    let env: T.WebGLRenderTarget | undefined
    const gpu = gl ? new T.WebGLRenderer({ canvas: c, context: gl, alpha: true, antialias: true }) : null
    if (gpu) {
      gpu.toneMapping = T.ACESFilmicToneMapping
      gpu.toneMappingExposure = 1.05
      const generator = new T.PMREMGenerator(gpu),
        room = new RoomEnvironment()
      env = generator.fromScene(room, 0.03)
      room.dispose()
      generator.dispose()
      scene.environment = env.texture
      scene.environmentIntensity = 0.75
      const main = new T.DirectionalLight(0xffeadb, 2.5),
        edge = new T.DirectionalLight(0x90b8ff, 3.7)
      main.position.set(-2, 4, 3)
      edge.position.set(3, 0, -3)
      scene.add(main, edge)
    }
    const lost = (e: Event) => {
      e.preventDefault()
      fallback(true)
    }
    c.addEventListener('webglcontextlost', lost)
    let prior = latest.current.params,
      item = buildSolid(id, prior)
    scene.add(item.group)
    let x = 0,
      y = 0,
      yaw = 0,
      pitch = 0,
      dirty = true
    c.onpointerdown = (e) => {
      x = e.clientX
      y = e.clientY
      c.setPointerCapture(e.pointerId)
    }
    c.onpointermove = (e) => {
      if (!c.hasPointerCapture(e.pointerId)) return
      yaw += (e.clientX - x) * 0.01
      pitch += (e.clientY - y) * 0.01
      x = e.clientX
      y = e.clientY
      dirty = true
    }
    let frame = 0,
      time = 0,
      last = 0,
      w = 0,
      h = 0
    function tick(now: number) {
      frame = requestAnimationFrame(tick)
      if (document.hidden || !c.clientHeight || !c.clientWidth) {
        last = 0
        return
      }
      const { paused, params } = latest.current
      if (prior !== params) {
        scene.remove(item.group)
        item.dispose()
        item = buildSolid(id, params)
        prior = params
        scene.add(item.group)
        dirty = true
      }
      if (c.clientWidth !== w || c.clientHeight !== h) {
        dirty = true
        w = c.clientWidth
        h = c.clientHeight
        camera.aspect = w / h
        camera.position.z = 6.14 / Math.min(1, w / h)
        camera.updateProjectionMatrix()
        gpu?.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(1_640_000 / (w * h))))
        gpu?.setSize(w, h, false)
      }
      if (paused && !dirty) {
        last = now
        return
      }
      if (!dirty && now - last < (gpu ? 20 : 72)) return
      if (!paused && last) time += Math.min(0.08, (now - last) / 1000)
      last = now
      dirty = false
      const turn = id === 3 && params.film ? 1.97 : id === 3 ? 0.54 : id === 4 ? 0.44 : id === 5 ? 0.91 : 0.8
      item.group.rotation.set(
        turn + pitch + 0.15 * Math.sin(time * 0.41),
        yaw + 0.22 * Math.cos(time * 0.31),
        time * 0.18 + 0.22,
        'YXZ',
      )
      item.animate(time)
      if (gpu) gpu.render(scene, camera)
      else if (ctx) points(ctx, item.group)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      item.dispose()
      env?.dispose()
      gpu?.dispose()
      c.removeEventListener('webglcontextlost', lost)
      c.onpointerdown = c.onpointermove = null
    }
  }, [id, cpu])
  function set(patch: Partial<Parameters>) {
    update((prev) => ({ ...prev, ...patch }))
  }
  const { film, period, neck, knot, thickness, degree, order, angle, length } = params
  const title =
    id === 3
      ? film
        ? 'Catenoid'
        : 'Gyroid approximation'
      : id === 4
        ? knots[knot][0]
        : id === 5
          ? 'Real spherical harmonic'
          : 'Geodesic on a torus'
  return (
    <>
      <canvas key={String(cpu)} ref={ref} aria-label={title + '. Drag to rotate.'} className="math-canvas" />
      <Controls>
        {id === 3 && (
          <>
            <div className="math-row">
              <button aria-pressed={!film} onClick={() => set({ film: false })}>
                Gyroid
              </button>
              <button aria-pressed={film} onClick={() => set({ film: true })}>
                Soap film
              </button>
            </div>
            {film ? (
              <label>
                Neck radius · {neck.toFixed(2)}
                <input
                  type="range"
                  min={0.62}
                  max={1.15}
                  step={0.01}
                  value={neck}
                  onChange={(e) => set({ neck: +e.target.value })}
                />
              </label>
            ) : (
              <label>
                Periods · {period.toFixed(2)}
                <input
                  type="range"
                  min={0.7}
                  max={2.6}
                  step={0.01}
                  value={period}
                  onChange={(e) => set({ period: +e.target.value })}
                />
              </label>
            )}
            <small>
              {film
                ? 'A soap film spanning two rings can form a catenoid. Its radius follows a hyperbolic cosine, and its mean curvature vanishes.'
                : 'A gyroid separates two interwoven networks. This trigonometric approximation traces the zero set of sin x cos y + sin y cos z + sin z cos x.'}
            </small>
          </>
        )}
        {id === 4 && (
          <>
            <label>
              Knot
              <select value={knot} onChange={(e) => set({ knot: +e.target.value })}>
                {knots.map(([name], i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tube radius · {thickness.toFixed(3)}
              <input
                type="range"
                min={0.025}
                max={0.15}
                step={0.005}
                value={thickness}
                onChange={(e) => set({ thickness: +e.target.value })}
              />
            </label>
            <small>
              Follow the light around the torus. The curve winds {knots[knot][1]} times around its central
              hole and {knots[knot][2]} around its tube. Coprime counts produce one closed knot.
            </small>
          </>
        )}
        {id === 5 && (
          <>
            <label>
              Degree ℓ · {degree}
              <input
                type="range"
                min={0}
                max={9}
                value={degree}
                onChange={(e) => set({ degree: +e.target.value, order: Math.min(order, +e.target.value) })}
              />
            </label>
            <label>
              Order m · {order}
              <input
                type="range"
                min={0}
                max={degree}
                disabled={!degree}
                value={order}
                onChange={(e) => set({ order: +e.target.value })}
              />
            </label>
            <small>
              Radius shows the magnitude of a real spherical harmonic. Orange and blue mark opposite signs.
              The degree and order change where the wave falls to zero.
            </small>
          </>
        )}
        {id === 9 && (
          <>
            <label>
              Launch angle · {angle}°
              <input
                type="range"
                min={0}
                max={90}
                value={angle}
                onChange={(e) => set({ angle: +e.target.value })}
              />
            </label>
            <label>
              Path length · {length.toFixed(1)}
              <input
                type="range"
                min={1}
                max={24}
                step={0.1}
                value={length}
                onChange={(e) => set({ length: +e.target.value })}
              />
            </label>
            <small>
              The gold path follows a geodesic, turning only as the surface requires. Gaussian curvature is
              positive on the red outer rim and negative on the blue inside.
            </small>
          </>
        )}
        <small>Drag the surface to turn it.</small>
      </Controls>
    </>
  )
}
