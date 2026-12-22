import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { useEffect, useRef, useState } from 'react'
import { studio, mesh, metal } from './studio'

const rocks = new Set([5, 8, 9, 11, 16, 19, 23, 26, 31, 33, 39, 43])
const tile = (n: number) => new T.Vector3((n % 7) - 3, 0.08, Math.floor(n / 7) - 3)
function neighbors(n: number) {
  return [n + 7, n - 7, n % 7 < 6 ? n + 1 : -1, n % 7 > 0 ? n - 1 : -1].filter(
    (k) => k >= 0 && k < 49 && !rocks.has(k),
  )
}
function route(start: number, end: number) {
  const q = [[start]],
    visited = new Set([start])
  for (const path of q) {
    const n = path[path.length - 1]
    if (n === end) return path.slice(1)
    for (const next of neighbors(n))
      if (!visited.has(next)) {
        q.push([...path, next])
        visited.add(next)
      }
  }
  return []
}
export default function Game() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [count, score] = useState(0),
    [game, replay] = useState(0)
  useEffect(() => {
    const c = canvas.current!,
      s = studio(c, 'relay')
    if (!s) return
    const sun = s.key(0xffe9c8, 4, 2, 6, -2)
    s.key(0x7394ff, 1, -2, 0, 3)
    s.scene.environmentIntensity = 0.66
    s.renderer.shadowMap.enabled = sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.normalBias = 0.015
    const white = metal(0xecebe4, 0.34, 0.3),
      black = metal(0x171920, 0.45, 0.42),
      red = metal(0xff5720, 0.31, 0.55)
    const blue = new T.MeshBasicMaterial({ color: 0x4aefff, toneMapped: false })
    const block = new RoundedBoxGeometry(0.98, 0.41, 0.98, 3, 0.065)
    const palette = [0x313948, 0x4b5566, 0x424b59].map((n) => metal(n, 0.68, 0.25))
    const tiles = Array.from({ length: 49 }, (_, n) => {
      const p = tile(n)
      const t = mesh(s.scene, block, palette[(n * 17) % 3], p.x, -0.24, p.z)
      t.receiveShadow = true
      if (rocks.has(n)) {
        const stone = mesh(s.scene, new T.DodecahedronGeometry(0.57), black, p.x, 0.32, p.z)
        stone.rotation.set(n, n * 0.5, n * 0.3)
        stone.castShadow = true
      }
      return t
    })
    const beacons = [0, 13, 21, 38, 48].map((n) => {
      const p = tile(n),
        o = mesh(s.scene, new T.OctahedronGeometry(0.255), blue, p.x, 0.6, p.z)
      const lamp = new T.PointLight(0x1feaff, 1.6, 1.8)
      o.add(lamp)
      mesh(s.scene, new T.TorusGeometry(0.28, 0.026, 6, 30), blue, p.x, 0, p.z).rotation.x = Math.PI / 2
      return { n, o }
    })
    const car = new T.Group()
    s.scene.add(car)
    mesh(car, new RoundedBoxGeometry(0.56, 0.28, 0.75, 4, 0.095), white, 0, 0.21)
    mesh(car, new RoundedBoxGeometry(0.49, 0.24, 0.4, 4, 0.078), red, 0, 0.41, -0.06)
    mesh(car, new RoundedBoxGeometry(0.41, 0.13, 0.19, 3, 0.04), black, 0, 0.428, 0.088)
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        mesh(car, new T.CylinderGeometry(0.16, 0.16, 0.145, 20), black, x * 0.29, 0.1, z * 0.23).rotation.z =
          Math.PI / 2
        mesh(car, new T.CylinderGeometry(0.07, 0.07, 0.15, 20), red, x * 0.29, 0.1, z * 0.23).rotation.z =
          Math.PI / 2
      }
    car.traverse((o) => (o.castShadow = true))
    let current = 24,
      path: number[] = []
    car.position.copy(tile(current))
    const keys = (e: KeyboardEvent) => {
      const n: Record<string, number> = { ArrowDown: 7, ArrowUp: -7, ArrowRight: 1, ArrowLeft: -1 }
      if (!n[e.key] || document.querySelector('dialog[open]')) return
      e.preventDefault()
      const next = current + n[e.key]
      if (neighbors(current).includes(next)) path = [next]
    }
    window.addEventListener('keydown', keys)
    c.onpointerdown = (e) => {
      const b = c.getBoundingClientRect()
      const ray = new T.Raycaster()
      ray.setFromCamera(
        new T.Vector2((2 * (e.clientX - b.left)) / b.width - 1, 1 - (2 * (e.clientY - b.top)) / b.height),
        s.camera,
      )
      const hit = ray.intersectObjects(tiles, false)[0]
      if (hit)
        path = route(
          current,
          tiles.findIndex((t) => t === hit.object),
        )
    }
    const stop = s.loop((dt, t, aspect) => {
      s.camera.position
        .set(7, 10, 9)
        .normalize()
        .multiplyScalar(15.6 / Math.min(1, aspect * 0.88))
      s.camera.lookAt(0, 0, 0)
      for (const { o, n } of beacons) {
        o.rotation.y = t * 1.7 + n
        o.position.y = 0.52 + 0.07 * Math.sin(t * 3 + n)
      }
      if (!path.length) return
      const dir = tile(path[0]).sub(car.position)
      car.rotation.y = Math.atan2(dir.x, dir.z)
      if (dir.length() < dt * 4.6) {
        current = path.shift()!
        car.position.copy(tile(current))
        const signal = beacons.find((b) => b.n === current)
        if (signal?.o.visible) {
          signal.o.visible = false
          score((n) => n + 1)
        }
      } else car.position.addScaledVector(dir.normalize(), dt * 4.6)
    })
    return () => {
      stop()
      window.removeEventListener('keydown', keys)
    }
  }, [game])
  return (
    <>
      <div className="pg-stage">
        <canvas className="pg-canvas" ref={canvas} />
        {count === 5 && (
          <button
            style={{ position: 'relative' }}
            className="pill solid"
            onClick={() => {
              score(0)
              replay(game + 1)
            }}
          >
            Signal restored · Replay
          </button>
        )}
      </div>
      <div className="pg-controls">
        <span aria-live="polite">{count} / 5 transmitters</span>
        <button
          onClick={() => {
            score(0)
            replay(game + 1)
          }}
        >
          Restart
        </button>
      </div>
    </>
  )
}
