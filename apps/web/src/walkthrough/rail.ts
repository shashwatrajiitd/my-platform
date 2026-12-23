import { hall } from './hall'
import { context } from './context'
import { race } from './race'
import { office } from './office'
import { dream } from './dream'
import * as T from 'three/webgpu'
import { V, arc, dust, random, release, smooth, stroke } from './form'
import { ink } from './ink'
import { foundry } from './foundry'
import type { Factory, Station, Live } from './contract'

const scenes: Record<number, Factory> = { 1: ink, 2: office, 3: context, 6: foundry, 10: dream, 11: race }
export type Shot = {
  score?: ReturnType<typeof import('./score').createScore>
  route: number[]
  live: Live
  position: number
  level: number
  layer: number
  pointer?: { index: number; x: number; y: number }
}

export async function rail(
  canvas: HTMLCanvasElement,
  read: () => Shot,
  fail: () => void,
  signal: AbortSignal,
) {
  const params = new URLSearchParams(location.search)
  const light = innerWidth < 760 || params.has('light')
  const renderer = new T.WebGPURenderer({
    canvas,
    alpha: true,
    antialias: !light,
    forceWebGL: params.has('gl') || !navigator.gpu,
  })
  await renderer.init()
  if (signal.aborted) {
    renderer.dispose()
    return
  }
  renderer.onDeviceLost = () => {
    if (!signal.aborted) fail()
  }
  const scene = new T.Scene()
  const room = hall(light)
  scene.add(room.group)
  const camera = new T.PerspectiveCamera(36, 1, 0.05, 65)
  const sun = new T.DirectionalLight(0xffedce, 2.3)
  sun.position.set(2, 5, 4)
  scene.add(new T.HemisphereLight(0xfff3e9, 0x463e53, 1.35), sun)
  const ray = new T.Raycaster()
  const rng = random(28)
  const stars = dust(light ? 1600 : 4700, () => {
    const a = V((rng() - 0.5) * 42, (rng() - 0.5) * 16, -1 - rng() * 16)
    return [a, a, rng() < 0.35 ? 0xaa5d38 : 0x67636f, 0.002 + rng() ** 5 * 0.009]
  })
  scene.add(stars.mesh)
  const thread = new T.Group()
  for (let j = 0; j < 24; j++) {
    thread.add(
      stroke(
        arc(
          (u) =>
            V(
              u * 132 - 10,
              -2.06 + 0.34 * Math.cos(u * 71 + j * 0.05) + 0.31 * Math.sin(39 * u + j * 0.055),
              -2.3 + 0.46 * Math.cos(u * 75 + j * 0.26),
            ),
          480,
        ),
        j % 3 ? 0xff6a21 : 0xffd99e,
        0.015,
      ),
    )
  }
  scene.add(thread)
  const active = new Map<number, Station & { chapter: number }>()
  let w = 0,
    h = 0,
    compact = false,
    distance = 8.4
  const resize = () => {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    compact = w / h < 1.05
    renderer.setPixelRatio(Math.min(light ? 1 : 1.5, devicePixelRatio))
    renderer.setSize(w, h, false)
    distance = Math.max(8.4, compact ? (10.8 * h) / w : (17.9 * h) / w)
    camera.setViewOffset(w, h, compact ? 0 : -w * 0.157, compact ? h * 0.155 : 0, w, h)
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  let clock = 0,
    last = performance.now(),
    raf = 0,
    pointer: Shot['pointer']
  const dispose = () => {
    cancelAnimationFrame(raf)
    observer.disconnect()
    for (const s of active.values()) s.dispose?.()
    active.clear()
    room.dispose?.()
    release(scene)
    renderer.dispose()
  }
  signal.addEventListener('abort', dispose, { once: true })
  const draw = (now: number) => {
    if (signal.aborted) return
    const dt = Math.min(0.064, (now - last) / 1000)
    last = now
    const shot = read()
    const i = Math.min(shot.route.length - 1, Math.floor(shot.position)),
      p = shot.position - i
    if (!(shot.route[i] === 8 && shot.live.waiting)) clock += dt
    const time = clock
    const travel = i === shot.route.length - 1 ? 0 : smooth(p, 0.79, 1)
    const x = 10 * (i + travel)
    const wave = Math.sin(travel * Math.PI)
    camera.position.set(
      x + 0.24 * Math.sin(time * 0.37) + wave * 0.7,
      1 + 0.14 * Math.cos(0.4 * time) + wave * 1.2,
      distance + wave * 1.5,
    )
    camera.lookAt(x, 0, 0)
    thread.position.x = x * 0.6
    thread.visible = shot.route[i] !== 12
    const frame = { p, time, dt, compact, level: 0, layer: shot.layer, live: shot.live }
    shot.score?.update(shot.route[i], frame)
    frame.level = shot.level = shot.score?.level() ?? 0
    if (shot.route[i] === 5 || shot.route[i] === 7)
      canvas.parentElement?.style.setProperty('--listening', String(frame.level))
    room.update(x, shot.route[i], frame)
    stars.mesh.position.x = x * 0.82
    stars.clock.value = time * 0.35
    for (const [k, s] of active) {
      if (s.chapter !== shot.route[k] || (k !== i && !(k === i + 1 && p > 0.65))) {
        s.dispose?.()
        release(s.group)
        active.delete(k)
      }
    }
    for (const k of p > 0.65 && i < shot.route.length - 1 ? [i, i + 1] : [i]) {
      const chapter = shot.route[k]
      if (!active.has(k) && scenes[chapter]) {
        const s = scenes[chapter](renderer, light)
        const anchor = new T.Group()
        anchor.position.x = 10 * k
        anchor.add(s.group)
        scene.add(anchor)
        active.set(k, { ...s, group: anchor, chapter })
      }
      const s = active.get(k)
      if (!s) continue
      if (k === i && shot.pointer && shot.pointer !== pointer) {
        pointer = shot.pointer
        if (pointer.index >= 0) s.stir?.(pointer.index, pointer.x, pointer.y)
        else if (s.stir) {
          ray.setFromCamera(new T.Vector2(pointer.x * 2 - 1, 1 - pointer.y * 2), camera)
          const targets = ['basin-0', 'basin-1', 'basin-2', 'basin-3', 'ink'].flatMap(
            (name) => s.group.getObjectByName(name) ?? [],
          )
          const hit = ray.intersectObjects(targets, false)[0]
          if (hit) {
            const pos = hit.object.worldToLocal(hit.point)
            const index = Number(hit.object.name.slice(-1)) || 0
            if (hit.uv) s.stir(index, hit.uv.x, 1 - hit.uv.y)
            else s.stir(index, 0.5 + pos.x / 1.35, 0.5 + pos.z / 1.35)
            canvas.dataset.stir = String(index)
          }
        }
      }
      s.update({
        p: k === i ? p : 0,
        time,
        dt,
        compact,
        level: shot.level,
        layer: shot.layer,
        live: k === i ? shot.live : undefined,
      })
    }
    renderer.render(scene, camera)
    const current = active.get(i)
    if (current) {
      canvas.parentElement?.querySelectorAll<HTMLElement>('[data-anchor]').forEach((el) => {
        const obj = current.group.getObjectByName(el.dataset.anchor!)
        if (!obj) return
        const xy = obj.getWorldPosition(new T.Vector3()).project(camera)
        if (
          el.matches(':hover, :focus-visible') &&
          el.style.top &&
          el.getAttribute('aria-pressed') !== 'true'
        )
          return
        el.style.left = Math.round(((1 + xy.x) * w) / 2) + 'px'
        el.style.top = Math.round(((1 - xy.y) * h) / 2) + 'px'
      })
    }
    if (params.has('stats')) {
      canvas.dataset.geometry = String(renderer.info.memory.geometries)
      canvas.dataset.textures = String(renderer.info.memory.textures)
      canvas.dataset.calls = String(renderer.info.render.drawCalls)
    }
    if (!canvas.dataset.backend)
      canvas.dataset.backend = renderer.coordinateSystem === T.WebGPUCoordinateSystem ? 'WebGPU' : 'WebGL2'
    canvas.dataset.scene = String(shot.route[i])
    raf = requestAnimationFrame(loop)
  }
  function loop(now: number) {
    try {
      draw(now)
    } catch (error) {
      console.error(error)
      fail()
    }
  }
  raf = requestAnimationFrame(loop)
}
