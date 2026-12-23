import * as T from 'three/webgpu'
import { V, arc, bloom, canvasTexture, dust, random, smooth, stroke } from './form'
import type { Factory } from './contract'

function printPaper() {
  const { ctx: c, tex } = canvasTexture(1080, 1320)
  const rng = random(132)
  const wash = c.createLinearGradient(0, 0, 1050, 1320)
  wash.addColorStop(0, '#c0aca0')
  wash.addColorStop(0.38, '#fff6db')
  wash.addColorStop(0.81, '#ead5b6')
  wash.addColorStop(1, '#b18d65')
  c.fillStyle = wash
  c.fillRect(0, 0, 1080, 1320)
  for (let i = 0; i < 140000; i++) {
    c.fillStyle = rng() < 0.48 ? '#54311910' : '#fffef426'
    c.fillRect(rng() * 1080, rng() * 1320, 1 + rng() * 7, 1 + rng() * 2)
  }
  function text(line: string, y: number, font: string, x = 85, color = '#231b16') {
    c.font = font
    c.fillStyle = color
    c.fillText(line, x, y)
  }
  text('✳  ATLAS', 130, 'bold 66px Georgia')
  text('SOW   /   001', 121, '30px monospace', 762)
  for (const y of [182, 862, 1150]) c.fillRect(85, y, 910, 2)
  text('Statement of work', 340, '111px Georgia')
  text('01   /   SCOPE', 447, '26px monospace', 85, '#924327')
  text('Reconcile twenty years of orders.', 512, '48px Georgia')
  text('02   /   SYSTEMS', 608, '26px monospace', 85, '#924327')
  text('Orders, billing and returns.', 673, '48px Georgia')
  text('03   /   OUTCOME', 760, '26px monospace', 85, '#924327')
  text('One revenue figure by Friday.', 823, '48px Georgia')
  text('SIGNED FOR ATLAS', 1232, '26px monospace')
  text('01  /  01', 1232, '26px monospace', 820)
  return tex
}

const signature = new T.CatmullRomCurve3(
  [
    [0, 0.83],
    [0.13, 0.58],
    [0.25, 0.1],
    [0.2, 0.07],
    [0.115, 0.78],
    [0.23, 0.59],
    [0.33, 0.3],
    [0.24, 0.5],
    [0.42, 0.53],
    [0.54, 0.05],
    [0.37, 0.55],
    [0.47, 0.45],
    [0.55, 0.61],
    [0.64, 0.33],
    [0.615, 0.52],
    [0.7, 0.37],
    [0.74, 0.55],
    [0.87, 0.43],
    [0.72, 0.59],
    [0.34, 0.94],
    [0.23, 0.92],
    [1, 0.53],
  ].map(([x, y]) => V((x - 0.5) * 2.48, -0.77 - y * 0.64, 0.035)),
)
// A two-buffer capillary field. Each paper fibre moves a fraction of the
// remaining mobile pigment to adjacent cells, then binds part of it.
function capillaries() {
  const w = 480,
    h = 160
  const { ctx, tex } = canvasTexture(w, h)
  const img = ctx.createImageData(w, h)
  let wet = new Float32Array(w * h),
    next = wet.slice(),
    last = 0,
    age = 0
  const rng = random(171),
    dry = wet.slice(),
    fibre = wet.map(() => rng() * 0.14 + 0.06)
  function drop(x: number, y: number, r: number) {
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++)
        if (i * i + j * j <= r * r) {
          const a = Math.round(x * w) + i,
            b = Math.round(y * h) + j
          if (a > 0 && a < w - 1 && b > 0 && b < h - 1) wet[a + b * w] += 1.8
        }
    age = 18
  }
  return {
    tex,
    drop,
    draw(q: number) {
      if (q < last - 0.001) {
        wet.fill(0)
        dry.fill(0)
        last = 0
        age = 1
      }
      const end = Math.floor(q * 1600)
      for (let i = Math.floor(last * 1600); i < end; i++) {
        const v = signature.getPointAt(i / 1600)
        drop(0.5 + v.x / 2.9, (-v.y - 0.71) / 0.97, Math.round(2.2 + 1.1 * Math.sin(i * 0.023)))
      }
      last = q
      if (age-- <= 0) return
      for (let i = w + 1; i < wet.length - w - 1; i++) {
        const flow = wet[i] + fibre[i] * (wet[i - 1] + wet[i + 1] + wet[i - w] + wet[i + w] - 4 * wet[i])
        dry[i] += flow * 0.18
        next[i] = flow * 0.82
        img.data[4 * i] = 21
        img.data[4 * i + 1] = 18
        img.data[4 * i + 2] = 17
        img.data[4 * i + 3] = Math.min(255, 240 * (dry[i] + flow))
      }
      ;[next, wet] = [wet, next]
      ctx.putImageData(img, 0, 0)
      tex.needsUpdate = true
    },
  }
}

export const ink: Factory = (_, light) => {
  const group = new T.Group(),
    paper = new T.Group()
  group.add(paper)
  const sheet = new T.Mesh(
    new T.PlaneGeometry(3.28, 4.01, 36, 36),
    new T.MeshBasicMaterial({ map: printPaper(), side: T.DoubleSide }),
  )
  const pos = sheet.geometry.attributes.position
  for (let i = 0; i < pos.count; i++)
    pos.setZ(i, 0.09 * Math.sin(pos.getY(i) * 1.75) * Math.pow(pos.getY(i) / 2, 2))
  paper.add(sheet)
  for (let i = 1; i <= 3; i++) {
    const copy = new T.Mesh(
      sheet.geometry,
      new T.MeshBasicMaterial({ color: i === 3 ? 0xbf6631 : 0x977750, side: T.DoubleSide }),
    )
    copy.position.set(0.025 * i, -0.015 * i, -0.045 * i)
    copy.rotation.z = i * 0.022
    paper.add(copy)
  }
  const pool = capillaries()
  const writing = new T.Mesh(
    new T.PlaneGeometry(2.9, 0.97),
    new T.MeshBasicMaterial({ map: pool.tex, transparent: true, depthWrite: false }),
  )
  writing.name = 'ink'
  writing.position.set(0, -1.195, 0.091)
  paper.add(writing)
  const nib = bloom(0xff6d21, 0.58)
  paper.add(nib)
  const knot = (u: number) => {
    const t = u * 2 * Math.PI
    return V(
      0.86 * (Math.sin(t) + 2 * Math.sin(2 * t)),
      0.77 * (Math.cos(t) - 2 * Math.cos(2 * t)) + 0.15,
      -0.94 * Math.sin(3 * t) + 0.4,
    )
  }
  const rng = random(30)
  const lint = dust(light ? 3200 : 11800, () => {
    const u = rng(),
      v = knot(u)
    const jitter = 0.22 * Math.pow(rng(), 3)
    v.add(V(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(jitter))
    return [
      v,
      signature.getPointAt(u).add(V(0, 0, 0.08)),
      rng() < 0.5 ? 0xff5719 : 0xffe3bc,
      0.004 + rng() * 0.011,
    ]
  })
  paper.add(lint.mesh)
  const curves = Array.from({ length: 14 }, (_, i) => {
    const a = arc(knot, 160)
    const path = stroke(a, i % 2 ? 0xff5914 : 0xfff5e1, 0.28)
    paper.add(path)
    return { a, path, b: arc((u) => signature.getPointAt(u), 160) }
  })
  const glow = bloom(0xff7324, 10, 0.3)
  glow.position.set(0, -0.25, -1.2)
  group.add(glow)
  return {
    group,
    stir: (_, x, y) => pool.drop(x, y, 5),
    update({ p, time }) {
      const fold = smooth(p, 0, 0.48),
        draw = smooth(p, 0.18, 0.68),
        lift = smooth(p, 0.72, 0.97)
      paper.rotation.set(
        -0.22 + Math.sin(time * 0.5) * 0.05,
        -0.32 + 0.08 * Math.sin(0.35 * time),
        -0.13 + 0.07 * lift,
      )
      paper.position.y = 0.17 * Math.sin(time * 0.51) - 0.1
      sheet.position.z = -2.8 * (1 - smooth(p, 0.01, 0.34))
      for (const child of paper.children.slice(1, 4)) child.visible = p > 0.32
      sheet.material.color.setScalar(0.09 + 0.91 * smooth(p, 0.045, 0.38))
      writing.visible = p > 0.3
      pool.draw(draw)
      nib.position.copy(signature.getPointAt(draw))
      nib.position.z = 0.13
      nib.visible = draw > 0 && draw < 1
      lint.phase.value = fold
      lint.clock.value = time
      lint.mesh.visible = fold < 1
      lint.swirl.value = 0.014 + 0.24 * Math.sin(fold * Math.PI)
      for (let j = 0; j < curves.length; j++) {
        const { path, a, b } = curves[j]
        const attr = path.geometry.attributes.position
        path.visible = fold < 1 || lift > 0
        if (!path.visible) continue
        path.material.opacity = lift ? 0.3 * lift : 0.24 * (1 - fold)
        for (let i = 0; i < a.length; i++) {
          const u = i / 160,
            alpha = fold * (1 - lift)
          const x = a[i].x * (1 - alpha) + b[i].x * alpha
          const y = a[i].y * (1 - alpha) + b[i].y * alpha
          attr.setXYZ(
            i,
            x + 0.055 * Math.sin(23 * u + time + j),
            y + Math.sin(j + u * 12 + time) * (0.065 + 0.14 * lift),
            a[i].z * (1 - alpha) + 0.15 + lift * 2,
          )
        }
        attr.needsUpdate = true
      }
    },
  }
}
