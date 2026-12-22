import * as T from 'three'
import { chapterScene, smooth, clamp } from '../math/chaosStage'
import { clusterSimulation, filaments, spiral, supercluster } from './cosmosClouds'
import { sky, planets } from './cosmosSky'
import type { Expansion } from './cosmosModel'

export type CosmosView = {
  page: number
  p: number
  paused: boolean
  matter: boolean
  dark: boolean
  model: Expansion
  gravity: number
  restart: number
  speed: number
  scrub: (amount: number) => void
}

export function mountCosmos(canvas: HTMLCanvasElement, caption: HTMLSpanElement, read: () => CosmosView) {
  const stage = chapterScene(canvas)
  if (!stage) {
    caption.textContent = 'WebGL 2 is required for this chapter.'
    return
  }
  const { scene, camera, renderer } = stage
  const background = sky(),
    local = planets()
  const mobile = canvas.clientWidth < 700
  const galaxy = spiral(mobile ? 37000 : 82000),
    neighbor = spiral(mobile ? 11000 : 23000)
  const web = filaments(mobile ? 47000 : 107000),
    fan = supercluster(),
    simulation = clusterSimulation()
  const clouds = [galaxy, neighbor, web, fan, simulation]
  const root = new T.Group()
  root.add(local.earth, local.solar, ...clouds.map((c) => c.points))
  scene.add(root, background.quad)
  scene.add(new T.AmbientLight(0xe4eeff, 0.29))
  let t = 0,
    yaw = 0,
    pitch = 0,
    lastX = 0,
    lastY = 0,
    reset = -1,
    previous = -1
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    lastX = e.clientX
    lastY = e.clientY
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    yaw += (e.clientX - lastX) * 0.008
    if (read().page === 2) pitch += 0.009 * (e.clientY - lastY)
    else read().scrub((lastY - e.clientY) / Math.min(230, canvas.clientHeight * 0.4))
    lastX = e.clientX
    lastY = e.clientY
  }
  const wheel = (e: WheelEvent) => {
    if (read().page === 2 || e.ctrlKey) return
    e.preventDefault()
    read().scrub(clamp(e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.002), -0.65, 0.65))
  }
  canvas.addEventListener('wheel', wheel, { passive: false })
  stage.animate((dt, aspect) => {
    const ui = read(),
      { page, p, paused, model } = ui
    const history = page === 0,
      scales = page === 1
    if (previous !== page) {
      yaw = pitch = 0
      previous = page
    }
    if (!paused) t += dt
    if (reset !== ui.restart) {
      reset = ui.restart
      simulation.reset()
    }
    const peak = (i: number) => 1 - smooth(Math.abs(p - i))
    const between = (a: number, b: number) => smooth((p - a) / (b - a))
    const plasma = history ? peak(1) : 0
    const early = history ? peak(0) : 0
    const cmb = history ? peak(2) : 0
    const first = history ? peak(4) : 0
    const disk = history ? peak(5) : scales ? peak(2) + peak(3) : 0
    const localGroup = scales ? peak(3) : 0
    const threads = history
      ? peak(3) * 0.45 + peak(4) + peak(6) + peak(7) + peak(8)
      : scales
        ? peak(5) + peak(6)
        : 0
    const globe = scales ? peak(0) : 0,
      sun = scales ? peak(1) : 0
    const domain = history ? model.scale(model.time(p)) : 1
    const expansion = history ? clamp(0.74 + domain * 0.26, 0.75, 4.8) : 1
    const density = history ? clamp(0.88 + model.matter * 0.39, 0.9, 1.32) : 1
    const viewScale = 1 / Math.min(1, aspect * 1.14)
    camera.position.z = (scales ? 4.04 : 3.91) * viewScale
    root.rotation.set(pitch, yaw, 0, 'YXZ')
    const skyUniforms = background.uniforms
    skyUniforms.time.value = t

    skyUniforms.ratio.value = aspect
    skyUniforms.early.value = early
    skyUniforms.plasma.value = plasma
    skyUniforms.cmb.value = cmb
    skyUniforms.stars.value = history ? between(3.45, 4.35) * (1 - 0.94 * peak(8)) : 0.88
    skyUniforms.fog.value = history ? between(3, 5) * (1 - 0.95 * peak(8)) : 1
    local.earth.visible = globe > 0
    local.solar.visible = sun > 0
    if (local.earth.visible || local.solar.visible) local.update(t)
    local.earth.scale.setScalar(Math.max(0.001, globe ** 2.4))
    local.uniforms.alpha.value = globe
    local.solar.scale.setScalar(Math.max(0.001, sun ** 0.9 + (1 - sun) * (p < 1 ? 3 : 0)))
    local.solar.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.material.transparent = true
        o.material.opacity = o.geometry.type === 'RingGeometry' ? 0.38 * sun : sun
      }
    })
    const zoom = history ? 0.92 + 0.16 * peak(5) : 1
    const volume = history ? between(3, 4) + 0.45 * (1 - between(3, 4)) : 1
    const dust = history ? Math.max(0, 1 - peak(8) * 0.85) : 1
    skyUniforms.nebula.value = disk * 0.53 + threads * 0.34 * dust
    for (const c of clouds) {
      const u = c.uniforms
      u.time.value = t
      u.dpr.value = renderer.getPixelRatio() * clamp(canvas.clientHeight / 700, 0.89, 1.55)
      u.visibleMatter.value = ui.matter ? 1 : 0
      u.darkMatter.value = ui.dark ? 1 : 0
      u.alpha.value = 0
    }
    galaxy.uniforms.alpha.value = disk * 1.12
    galaxy.points.scale.setScalar(zoom * (1 - localGroup * 0.59))
    galaxy.points.position.set(-0.61 * localGroup, -0.11 * localGroup, 0)
    galaxy.points.rotation.set(-0.81 + 0.19 * Math.sin(t * 0.14), 0.19, 0.43 + t * 0.013)
    neighbor.uniforms.alpha.value = localGroup * 1.12
    neighbor.points.scale.setScalar(0.36)
    neighbor.points.position.set(0.52, 0.14, 0.04)
    neighbor.points.rotation.set(0.87, 0.52, -0.56 - t * 0.028)
    web.uniforms.alpha.value = threads * dust * density + early * 0.52 + plasma * 0.74
    web.uniforms.collapse.value = history ? clamp(0.24 + 0.79 * between(3, 6) + 0.1 * model.matter) : 1
    web.uniforms.horizon.value = scales ? peak(6) : 0
    web.uniforms.distanceScale.value = early + plasma > 0 ? 0.14 + between(-0.1, 0.84) * 1.87 : expansion
    web.uniforms.light.value =
      early + plasma > 0 ? 1 : history ? 0.39 * between(3.1, 4.1) + 0.61 * between(4.1, 5.9) : 1
    web.uniforms.early.value = early + plasma
    web.points.rotation.set(
      0.19 * Math.cos(t * 0.11),
      0.24 * Math.sin(t * 0.1),
      -0.145 + 0.04 * Math.cos(t * 0.14),
    )
    web.points.scale.setScalar(1 - 0.09 * first)
    web.uniforms.dpr.value *= 1 + 0.28 * (history ? peak(7) : 0)
    web.uniforms.darkMatter.value = ui.dark ? Math.max(volume, 0.3) : 0
    fan.uniforms.alpha.value = scales ? peak(4) : 0
    fan.points.rotation.set(0.21, 0.17 * Math.sin(t * 0.16), 0.26)
    simulation.uniforms.alpha.value = page === 2 ? 1 : 0
    simulation.uniforms.visibleMatter.value = 1
    simulation.points.rotation.x = 0.28
    if (page === 2) {
      simulation.update(paused ? 0 : dt * ui.speed * 0.37, ui.gravity)
      const text = '512 bodies · ' + simulation.backend() + ' · Softened gravity'
      if (caption.textContent !== text) caption.textContent = text
    }
    for (const c of clouds) {
      c.points.visible = c.uniforms.alpha.value > 0.001
      if (mobile && c !== simulation) {
        const limit = c.position.count
        c.points.geometry.setDrawRange(0, Math.floor(limit * (0.51 + 0.49 * c.uniforms.alpha.value)))
      }
    }
  })
  return () => {
    canvas.removeEventListener('wheel', wheel)
    simulation.dispose()
    local.dispose()
    stage.dispose()
  }
}
