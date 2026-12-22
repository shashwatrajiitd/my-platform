import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { chapterScene, clamp } from '../math/chaosStage'
import { workbench, type Experiment } from './physicalModelsBench'
import { levitation, superconductor, ferrofluid, fusion } from './physicalModelsFields'
import { radiation, vortex, bridge } from './physicalModelsLight'
import type { LabState } from './studies'

const experiments: Record<number, Experiment> = {
  2: superconductor,
  3: vortex,
  6: ferrofluid,
  10: radiation,
  11: levitation,
  13: fusion,
  14: bridge,
}
export function render(
  canvas: HTMLCanvasElement,
  caption: HTMLElement,
  id: number,
  settings: () => LabState,
) {
  const stage = chapterScene(canvas)
  if (!stage) {
    caption.textContent = 'Enable WebGL 2 to view the 3D experiment.'
    return () => {}
  }
  const { camera, renderer, scene, reduced } = stage
  const root = new T.Group()
  scene.add(root)
  let environment: T.WebGLRenderTarget | undefined
  if ([2, 6, 11, 13].includes(id)) {
    renderer.toneMapping = T.ACESFilmicToneMapping
    const gen = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment()
    environment = gen.fromScene(room, 0.038)
    scene.environment = environment.texture
    scene.environmentIntensity = id === 13 ? 0.62 : 0.96
    gen.dispose()
    room.dispose()
    const key = new T.DirectionalLight(0xffe5c7, 2.5),
      rim = new T.DirectionalLight(0x80c6ff, 4.2)
    key.position.set(5, 7, 2)
    rim.position.set(-2, 3, -4)
    scene.add(key, rim)
  }
  const bench = workbench(root, camera),
    { view, uniforms } = bench
  const display = experiments[id](bench)
  let down = false,
    manual = false,
    x = 0,
    y = 0,
    rx = 0,
    ry = 0,
    zoom = 1
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return
    x = e.clientX
    y = e.clientY
    down = true
    manual = true
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!down || !e.isPrimary) return
    ry += (e.clientX - x) * 0.008
    rx = clamp(rx + (e.clientY - y) * 0.008, -1.55 - view.x, 1.55 - view.x)
    x = e.clientX
    y = e.clientY
  }
  canvas.onpointercancel = canvas.onpointerup = (e) => {
    if (e.isPrimary) down = false
  }
  canvas.ondblclick = () => {
    rx = ry = 0
    zoom = 1
    manual = false
  }
  canvas.onwheel = (e) => {
    if (e.ctrlKey || e.metaKey) return
    e.preventDefault()
    zoom = clamp(zoom * Math.exp(e.deltaY * 0.001), 0.57, 1.75)
  }
  stage.animate((delta, aspect) => {
    const state = settings()
    const dt = state.paused ? 0 : delta * (reduced ? 0.27 : 1)
    uniforms.time.value += dt
    uniforms.field.value = state.value
    uniforms.variant.value = state.choice
    uniforms.heightPx.value = canvas.height
    if (!manual && !reduced) ry += dt * view.auto
    const compact = clamp((680 - canvas.clientHeight) / 290)
    const fit = Math.max(1, 1 / aspect) * zoom * (1 + compact * (id === 11 ? 0.23 : 0.085))
    camera.position.set(0, 0, view.distance * fit)
    camera.rotation.set(0, 0, 0)
    if (id !== 14) camera.position.y = compact * 0.11
    root.rotation.set(view.x + rx, view.y + ry, 0, 'XYZ')
    const label = display(state, dt, fit)
    if (caption.textContent !== label) caption.textContent = label
  })
  return () => {
    canvas.ondblclick = canvas.onwheel = null
    environment?.dispose()
    stage.dispose()
  }
}
