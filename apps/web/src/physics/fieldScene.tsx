import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import type { ChapterProps } from '../math/shared'

export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(x, max))
export const tau = 2 * Math.PI
export function randomSequence(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function add<P extends T.Object3D>(parent: T.Object3D, object: P, x = 0, y = 0, z = 0) {
  object.position.set(x, y, z)
  parent.add(object)
  return object
}
export function mesh(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  material: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  return add(parent, new T.Mesh(geometry, material), x, y, z)
}
export function glow(parent: T.Object3D, color: number, r: number) {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const ctx = c.getContext('2d')!,
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.11, '#fff9')
  g.addColorStop(0.5, '#fff2')
  g.addColorStop(1, '#fff0')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  const lamp = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(c),
      color,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  )
  lamp.scale.setScalar(r)
  parent.add(lamp)
  return lamp
}
export function disposeScene(root: T.Object3D) {
  const materials = new Set<T.Material>()
  root.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Sprite || o instanceof T.Points || o instanceof T.Line) {
      if (!(o instanceof T.Sprite)) o.geometry.dispose()
      for (const m of [o.material].flat()) materials.add(m)
    }
  })
  for (const m of materials) {
    for (const v of Object.values(m)) if (v instanceof T.Texture) v.dispose()
    m.dispose()
  }
  root.clear()
}
type Space = {
  root: T.Group
  camera: T.PerspectiveCamera
  canvas: HTMLCanvasElement
  stage: number
  refresh: () => void
}
export type Lesson<C> = {
  advance: (s: {
    v: C
    time: number
    dt: number
    aspect: number
    tour: boolean
    progress: number
    paused: boolean
  }) => string
  stop?: () => void
  press?: (e: PointerEvent) => boolean
  move?: (e: PointerEvent) => void
  release?: (e: PointerEvent) => void
}
export type Experiment<C> = (space: Space) => Lesson<C>
export function useLaboratory<C>(
  props: ChapterProps,
  settings: C,
  names: string[],
  factory: Experiment<C>,
  poster: string,
) {
  const [stage, choose] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLSpanElement>(null)
  const state = useRef({ ...props, settings, stage })
  state.current = { ...props, settings, stage }
  useEffect(() => {
    const c = canvas.current!,
      text = caption.current!
    const gl = c.getContext('webgl2', { alpha: true, antialias: true })
    if (!gl) {
      c.style.background = 'url(/physics/' + poster + '.webp) center / cover'
      text.textContent = 'Static preview · WebGL 2 unavailable'
      return
    }
    const renderer = new T.WebGLRenderer({ canvas: c, context: gl, antialias: true, alpha: true })
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(39, 1, 0.02, 140)
    const orbit = add(scene, new T.Group()),
      root = add(orbit, new T.Group())
    const seed = randomSequence(2921),
      stars = new Float32Array(5200 * 3)
    for (let i = 0; i < stars.length; i += 3) {
      stars[i] = (seed() - 0.5) * 60
      stars[i + 1] = (seed() - 0.5) * 36
      stars[i + 2] = -8 - 30 * seed()
    }
    const adorn = add(
      scene,
      new T.Points(
        new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(stars, 3)),
        new T.PointsMaterial({
          color: 0x90aeef,
          transparent: true,
          opacity: 0.52,
          size: 0.025,
          depthWrite: false,
        }),
      ),
    )
    add(scene, new T.HemisphereLight(0xe6efff, 0x554760, 1.55))
    add(scene, new T.DirectionalLight(0xd3deff, 2.4), 4, 4, 6)
    add(scene, new T.DirectionalLight(0x7585ff, 1.5), -3, 1, -5)
    let lesson: Lesson<C> | undefined,
      current = -1,
      time = 0,
      width = 0,
      height = 0,
      last = performance.now(),
      previous: typeof state.current | undefined
    let moved = false,
      custom = false,
      cx = 0,
      cy = 0
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId)
      cx = e.clientX
      cy = e.clientY
      custom = state.current.mode === 'explore' && !!lesson?.press?.(e)
      moved = true
    }
    c.onpointermove = (e) => {
      if (!c.hasPointerCapture(e.pointerId)) return
      if (custom) lesson?.move?.(e)
      else {
        orbit.rotation.y += ((e.clientX - cx) * 4) / c.clientWidth
        orbit.rotation.x = clamp(orbit.rotation.x + ((e.clientY - cy) * 3) / c.clientHeight, -1.41, 1.41)
      }
      cx = e.clientX
      cy = e.clientY
      moved = true
    }
    c.onlostpointercapture = (e) => {
      custom = false
      lesson?.release?.(e)
    }
    renderer.setAnimationLoop((now) => {
      const data = state.current
      const w = c.clientWidth,
        h = c.clientHeight
      if (document.hidden || !w || !h) return
      const resize = w !== width || h !== height
      if (!resize && !moved && data === previous && (data.paused || now - last < 24)) return
      const newTour = previous?.mode !== data.mode && data.mode === 'experience'
      previous = data
      moved = false
      if (resize) {
        width = w
        height = h
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7, Math.sqrt(1600000 / (w * h))))
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
      const dt = data.paused ? 0 : clamp((now - last) * 0.001, 0, 0.08)
      last = now
      if (data.stage !== current || !lesson || newTour) {
        lesson?.stop?.()
        disposeScene(root)
        current = data.stage
        time = 0
        orbit.rotation.set(0, 0, 0)
        root.rotation.set(0, 0, 0)
        camera.position.set(0, 0, 7)
        root.position.set(0, 0, 0)
        root.scale.setScalar(1)
        lesson = factory({
          root,
          camera,
          stage: current,
          canvas: c,
          refresh: () => {
            moved = true
          },
        })
      }
      const tour = data.mode === 'experience'
      time += dt
      if (tour && time >= 16) {
        choose((current + 1) % names.length)
        time = 0
        return
      }
      const summary = lesson.advance({
        v: data.settings,
        time,
        dt,
        aspect: camera.aspect,
        tour,
        progress: time / 16,
        paused: data.paused,
      })
      if (text.textContent !== summary) text.textContent = summary
      const fade = tour && !data.paused ? Math.min(1, 0.18 + time * 1.8, (16 - time) * 2) : 1
      c.style.opacity = String(fade)
      adorn.rotation.z = 0.013 * time
      camera.lookAt(0, 0, 0)
      renderer.render(scene, camera)
    })
    return () => {
      renderer.setAnimationLoop(null)
      c.onpointerdown = c.onpointermove = c.onlostpointercapture = null
      lesson?.stop?.()
      disposeScene(scene)
      renderer.dispose()
    }
  }, [names, factory, poster])
  const picker = (
    <div className="math-row">
      {names.map((n, i) => (
        <button key={n} aria-pressed={i === stage} onClick={() => choose(i)}>
          {n}
        </button>
      ))}
    </div>
  )
  const viewport = (
    <>
      <canvas
        className="math-canvas"
        ref={canvas}
        aria-label={names[stage] + '. Drag to explore the scene.'}
        style={{ cursor: 'grab' }}
      />
      <div className="math-caption" style={{ lineHeight: 1.6 }}>
        <span style={{ color: 'var(--tint)' }}>
          {String(stage + 1).padStart(2, '0')} / {names[stage]}
        </span>
        <br />
        <span style={{ textTransform: 'none' }} ref={caption} />
      </div>
    </>
  )
  return { stage, picker, viewport, guidePicker: <div className="math-controls">{picker}</div> }
}
