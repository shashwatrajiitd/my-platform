import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { clamp } from './hooks'

export const tau = 2 * Math.PI
export function studio(canvas: HTMLCanvasElement, poster: string, light = true) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!gl) {
    canvas.style.background = 'center / cover url(/play/' + poster + '.webp)'
    canvas.setAttribute('aria-label', 'Static preview · WebGL 2 unavailable')
    return
  }
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.05, 100)
  camera.position.z = 7
  let env: T.WebGLRenderTarget | undefined
  if (light) {
    const gen = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment()
    env = gen.fromScene(room, 0.03)
    scene.environment = env.texture
    room.dispose()
    gen.dispose()
  }
  function key(color: number, intensity: number, x: number, y: number, z: number) {
    const sun = new T.DirectionalLight(color, intensity)
    sun.position.set(x, y, z)
    scene.add(sun)
    return sun
  }
  function loop(update: (dt: number, time: number, aspect: number) => void) {
    let last = performance.now(),
      time = 0,
      w = 0,
      h = 0
    renderer.setAnimationLoop((now) => {
      const dt = clamp((now - last) * 0.001, 0, 0.05)
      last = now
      if (document.hidden || !canvas.clientHeight) return
      if (!renderer.xr.isPresenting && (w !== canvas.clientWidth || h !== canvas.clientHeight)) {
        w = canvas.clientWidth
        h = canvas.clientHeight
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8, Math.sqrt(2100000 / (w * h))))
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
      time += dt
      update(dt, time, camera.aspect)
      renderer.render(scene, camera)
    })
    return () => {
      renderer.setAnimationLoop(null)
      const materials = new Set<T.Material>()
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
          o.geometry.dispose()
          for (const m of [o.material].flat()) materials.add(m)
        }
        if (o instanceof T.DirectionalLight) o.shadow.dispose()
      })
      for (const m of materials) {
        for (const x of Object.values(m)) if (x instanceof T.Texture) x.dispose()
        m.dispose()
      }
      env?.dispose()
      renderer.dispose()
    }
  }
  return { scene, camera, renderer, key, loop }
}

export function mesh(parent: T.Object3D, shape: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(shape, mat)
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
export function metal(color: number, roughness = 0.28, metalness = 0.9) {
  return new T.MeshStandardMaterial({ color, roughness, metalness })
}
export function drag(canvas: HTMLCanvasElement, move: (dx: number, dy: number) => void) {
  let x = 0,
    y = 0
  canvas.onpointerdown = (e) => {
    x = e.clientX
    y = e.clientY
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    move((e.clientX - x) / canvas.clientWidth, (e.clientY - y) / canvas.clientHeight)
    x = e.clientX
    y = e.clientY
  }
}
