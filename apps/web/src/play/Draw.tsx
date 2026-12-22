import * as T from 'three'
import { useEffect, useRef, useState } from 'react'
import { context, frames, pointer, usePlaying } from './hooks'
import { mesh, studio, tau } from './studio'

function weave() {
  const c = document.createElement('canvas')
  c.width = 1536
  c.height = 960
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#f0541a'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.strokeStyle = '#ffebce'
  ctx.lineWidth = 6
  ctx.strokeRect(42, 42, 1452, 876)
  for (let i = 0; i < 27; i++) {
    ctx.beginPath()
    ctx.ellipse(768, 480, 562 - i * 14, 341, i * 0.051, 0, tau)
    ctx.stroke()
  }
  ctx.fillStyle = '#ffebce'
  ctx.font = 'bold 38px monospace'
  ctx.fillText('S/R', 86, 118)
  ctx.fillText('06', 1380, 870)
  ctx.fillStyle = '#51140035'
  for (let i = 0; i < 1536; i += 4) {
    ctx.fillRect(i, 0, 1, 960)
    ctx.fillRect(0, i, 1536, 1)
  }
  const map = new T.CanvasTexture(c)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function Silk() {
  const [cut, tool] = useState(false),
    [wind, blow] = useState(52),
    [id, reset] = useState(0),
    [play, run] = usePlaying()
  const ref = useRef<HTMLCanvasElement>(null)
  const v = useRef({ wind, cut, play })
  v.current = { wind, cut, play }
  useEffect(() => {
    const c = ref.current!,
      s = studio(c, 'silk')
    if (!s) return
    const cols = 72,
      rows = 45,
      stride = cols + 1
    const g = new T.PlaneGeometry(4.8, 3, cols, rows)
    const sheet = mesh(
      s.scene,
      g,
      new T.MeshPhysicalMaterial({
        map: weave(),
        sheen: 0.73,
        sheenColor: 0xffcb9c,
        sheenRoughness: 0.53,
        roughness: 0.75,
        side: T.DoubleSide,
      }),
    )
    sheet.frustumCulled = false
    const pos = g.attributes.position
    const particles = Array.from({ length: pos.count }, (_, i) => {
      const p = new T.Vector3().fromBufferAttribute(pos, i)
      p.z = Math.sin(p.x * 8) * 0.072
      p.x *= 0.93
      return { p, old: p.clone(), fixed: i < stride && i % 12 === 0, dead: false }
    })
    const links: { a: number; b: number; rest: number }[] = []
    for (let i = 0; i < particles.length; i++) {
      if (i % stride) links.push({ a: i, b: i - 1, rest: 4.8 / cols })
      if (i >= stride) links.push({ a: i, b: i - stride, rest: 3 / rows })
      if (i >= stride && i % stride) links.push({ a: i, b: i - stride - 1, rest: (Math.SQRT2 * 3) / rows })
    }
    s.scene.environmentIntensity = 0.31
    const key = s.key(0xfff6ed, 3.4, 4, 1.5, 2.8)
    s.key(0x73a0ff, 1.7, -3, 0, -2)
    key.castShadow = sheet.castShadow = sheet.receiveShadow = s.renderer.shadowMap.enabled = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.normalBias = 0.024
    const indices = Array.from(g.index!.array)
    const target = new T.Vector3()
    let grabbed = -1
    function pick(e: PointerEvent) {
      const { x, y } = pointer({ currentTarget: c, clientX: e.clientX, clientY: e.clientY })
      target
        .set(x * 2 - 1, 1 - y * 2, 0)
        .unproject(s!.camera)
        .sub(s!.camera.position)
        .normalize()
      target.multiplyScalar((0.36 - s!.camera.position.z) / target.z).add(s!.camera.position)
      let best = 0.35,
        changed = false
      particles.forEach(({ p, fixed, dead }, i) => {
        if (fixed || dead) return
        const d = Math.hypot(target.x - p.x, target.y - p.y)
        if (v.current.cut && d < 0.128) {
          particles[i].dead = changed = true
        } else if (e.type === 'pointerdown' && d < best) {
          best = d
          grabbed = i
        }
      })
      if (changed) {
        const remaining: number[] = []
        for (let j = 0; j < indices.length; j += 3) {
          const [a, b, d] = indices.slice(j, j + 3)
          if (!particles[a].dead && !particles[b].dead && !particles[d].dead) remaining.push(a, b, d)
        }
        g.setIndex(remaining)
      }
    }
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId)
      pick(e)
      run(true)
    }
    c.onpointermove = (e) => {
      if (c.hasPointerCapture(e.pointerId)) pick(e)
    }
    c.onlostpointercapture = () => {
      grabbed = -1
    }
    const delta = new T.Vector3()
    let time = 0,
      clock = 0
    return s.loop((dt, _, aspect) => {
      s.camera.position.z = Math.max(7.15, 9.3 / aspect)
      if (v.current.play) clock += dt
      while (clock >= 1 / 90) {
        clock -= 1 / 90
        time += 1 / 90
        particles.forEach(({ p, old, fixed, dead }, i) => {
          if (fixed || dead) return
          delta.subVectors(p, old).multiplyScalar(0.982)
          old.copy(p)
          p.add(delta)
          p.y -= 0.0016
          p.z +=
            0.000024 * v.current.wind * (Math.sin(time * 3 + p.x * 3 + p.y) + Math.sin(p.x * 5.2 - time * 5))
          if (i === grabbed) p.copy(target)
        })
        for (let j = 0; j < 6; j++)
          for (const { a, b, rest } of links) {
            const p = particles[a],
              q = particles[b]
            if (p.dead || q.dead) continue
            delta.subVectors(q.p, p.p)
            const k = 0.5 * (1 - rest / Math.max(0.0001, delta.length()))
            if (!p.fixed && grabbed !== a) p.p.addScaledVector(delta, k)
            if (!q.fixed && grabbed !== b) q.p.addScaledVector(delta, -k)
          }
      }
      particles.forEach(({ p }, i) => pos.setXYZ(i, p.x, p.y, p.z))
      pos.needsUpdate = true
      g.computeVertexNormals()
    })
  }, [id, run])
  return (
    <>
      <div className="pg-stage" style={{ cursor: cut ? 'crosshair' : 'grab' }}>
        <canvas className="pg-canvas" ref={ref} />
      </div>
      <div className="pg-controls">
        <button onClick={() => tool(!cut)} aria-pressed={cut}>
          Scissors
        </button>
        <label>
          Wind <input type="range" value={wind} onChange={(e) => blow(+e.target.value)} />
        </label>
        <button onClick={() => run(!play)}>{play ? 'Pause' : 'Play'}</button>
        <button onClick={() => reset(id + 1)}>Reset</button>
      </div>
    </>
  )
}

export function Garden() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [mode, set] = useState(0),
    [play, run] = usePlaying(),
    [depth, adjust] = useState(7)
  const cursor = useRef({ x: 0.5, y: 0.5 }),
    v = useRef({ depth, play })
  v.current = { depth, play }
  useEffect(() => {
    const canvas = ref.current!
    const paths = Array.from({ length: 3800 }, () => [Math.random(), Math.random(), Math.random()])
    let t = 0
    const { ctx, w, h } = context(canvas)
    ctx.clearRect(0, 0, w, h)
    return frames((_, dt) => {
      const { ctx, w, h } = context(canvas),
        { depth, play } = v.current
      if (play) t += dt
      const { x, y } = cursor.current
      ctx.fillStyle = mode === 0 ? '#08121014' : '#071613'
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      if (mode === 0) {
        for (const p of paths) {
          const a =
            2 * Math.cos(p[0] * depth + t * 0.2) +
            2 * Math.sin(p[1] * depth + t * 0.3) +
            Math.atan2(y - p[1], x - p[0])
          ctx.beginPath()
          ctx.moveTo(w * p[0], h * p[1])
          p[0] += Math.cos(a) * 0.003
          p[1] += Math.sin(a) * 0.005
          ctx.strokeStyle = p[2] > 0.87 ? '#ffd08388' : '#4edfc949'
          ctx.lineTo(w * p[0], h * p[1])
          ctx.stroke()
          if (p[0] > 1 || p[0] < 0 || p[1] > 1 || p[1] < 0 || Math.random() < 0.006) {
            p[0] = Math.random()
            p[1] = Math.random()
          }
        }
      } else if (mode === 1) {
        function branch(px: number, py: number, a: number, length: number, d: number) {
          const nx = px + Math.cos(a) * length,
            ny = py + Math.sin(a) * length
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(nx, ny)
          ctx.lineWidth = 0.55 + d * 0.44
          ctx.strokeStyle = d > 2 ? '#5dd3b1a1' : '#ffdc95ae'
          ctx.stroke()
          if (d > 0)
            for (const dir of [-1, 1])
              branch(
                nx,
                ny,
                a + dir * (0.13 + x * 0.94) + 0.14 * Math.sin(t + y * 4 + d),
                length * 0.77,
                d - 1,
              )
        }
        branch(w / 2, h * 0.94, -Math.PI / 2, Math.min(w * 0.24, h * 0.235), depth)
      } else {
        const n = depth * 9
        for (let i = 0; i < n; i++) {
          const a = t * 0.23 + (i * tau) / n
          ctx.beginPath()
          ctx.ellipse(w * x, h * y, w * 0.24, h * (0.16 + 0.06 * Math.cos(i * 0.6 + t)), a, 0, tau)
          ctx.strokeStyle = i % 5 ? '#4af9ae5c' : '#f8ad58bd'
          ctx.stroke()
        }
      }
      ctx.globalCompositeOperation = 'source-over'
    })
  }, [mode])
  return (
    <>
      <div className="pg-stage">
        <canvas className="pg-canvas" ref={ref} onPointerMove={(e) => (cursor.current = pointer(e))} />
      </div>
      <div className="pg-controls">
        {['Flow', 'Branches', 'Rosette'].map((n, i) => (
          <button key={n} aria-pressed={i === mode} onClick={() => set(i)}>
            {n}
          </button>
        ))}
        <label>
          Detail{' '}
          <input type="range" min={3} max={11} value={depth} onChange={(e) => adjust(+e.target.value)} />
        </label>
        <button onClick={() => run(!play)}>{play ? 'Freeze phase' : 'Animate'}</button>
      </div>
    </>
  )
}
