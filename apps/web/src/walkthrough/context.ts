import * as T from 'three/webgpu'
import type { Factory } from './contract'
import { V, arc, bloom, canvasTexture, dust, random, smooth, stroke } from './form'

const labels = ['SOW', 'BRD', 'PRD']
const palette = [0xffab58, 0xff6731, 0xffdaa0, 0xb2eedb]
const tau = Math.PI * 2

// A curled page, a second leaf beneath it, and a line missing from the draft.
// Readable copies of decisions and requirements live in the HTML controls.
function leaf(index: number) {
  const { ctx, tex } = canvasTexture(424, 584)
  const wash = ctx.createLinearGradient(0, 0, 395, 580)
  wash.addColorStop(0, '#c1a47d')
  wash.addColorStop(0.35, '#fff5dd')
  wash.addColorStop(0.6, '#f4e2c7')
  wash.addColorStop(1, '#b9885a')
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, 424, 584)
  const rng = random(72)
  for (let i = 0; i < 6700; i++) {
    ctx.fillStyle = rng() < 0.5 ? '#fff9de32' : '#76442113'
    ctx.fillRect(rng() * 424, rng() * 584, 1 + rng() * 4, 1 + rng() * 2)
  }
  ctx.font = 'bold 27px Georgia'
  ctx.fillStyle = '#813814'
  ctx.fillText('✳ ATLAS', 35, 60)
  ctx.font = '22px monospace'
  ctx.fillText('0' + (index + 1), 354, 60)
  ctx.fillStyle = '#312117'
  ctx.fillRect(35, 91, 354, 2)
  ctx.font = '96px Georgia'
  ctx.fillText(labels[index], 32, 202)
  ctx.font = '28px Georgia'
  ctx.fillText(['Signed scope', 'Business requirements', 'Product requirements'][index], 35, 256)
  ctx.fillStyle = '#795536'
  for (let row = 0; row < 8; row++) {
    if (index === 1 && row === 3) continue
    ctx.fillRect(36, 305 + row * 20, row === 7 ? 137 : 227 + 115 * rng(), 5)
  }
  ctx.fillRect(35, 524, 354, 2)
  const plane = new T.PlaneGeometry(1.44, 1.98, 12, 18)
  const positions = plane.getAttribute('position')
  for (let j = 0; j < positions.count; j++) {
    const x = positions.getX(j),
      y = positions.getY(j)
    positions.setZ(j, 0.045 * Math.sin(1.9 * y + x) + 0.08 * x * x)
  }
  const group = new T.Group()
  const sheet = new T.Mesh(plane, new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }))
  const back = new T.Mesh(plane, new T.MeshBasicMaterial({ color: 0xa46734, side: T.DoubleSide }))
  back.position.set(0.038, -0.042, -0.046)
  back.rotation.z = -0.047
  const marker = new T.Group()
  marker.name = labels[index]
  marker.position.y = -1.27
  group.add(sheet, back, marker)
  return { group, sheet }
}

export const context: Factory = (_, light) => {
  const group = new T.Group(),
    library = new T.Group()
  group.add(library)
  const rng = random(52)
  const points = [
    V(-2.49, 1.23, -0.4),
    V(-1.36, 1.93, -0.6),
    V(1.28, 1.69, -0.42),
    V(2.53, 0.87, -0.18),
    V(-1.54, 0.66, 0.28),
    V(1.52, 0.44, 0.14),
    V(-2.96, -0.3, 0.1),
    V(2.88, -0.92, 0.2),
    V(-1.08, -1.29, 0.37),
    V(0.98, -1.58, 0.23),
    V(-0.25, 2.33, -1.2),
    V(0.11, 1.06, 0.18),
  ]
  const center = points.length - 1
  const constellation = new T.Group()
  library.add(constellation)
  const nodes = points.map((point, i) => {
    const node = new T.Group()
    const color = palette[i % 4]
    const gem = new T.Mesh(
      new T.OctahedronGeometry(i === center ? 0.14 : 0.056),
      new T.MeshBasicMaterial({ color }),
    )
    const halo = bloom(color, i === center ? 2.3 : 1.14, 0.86)
    const ray = stroke([V(-0.18, 0, 0), V(0.18, 0, 0)], color, 0.6)
    const pole = stroke([V(0, -0.13, 0), V(0, 0.13, 0)], color, 0.5)
    node.add(gem, halo, ray, pole)
    node.position.copy(point)
    constellation.add(node)
    return { node, gem, halo }
  })
  const answer = nodes[center]
  const label = new T.Group()
  label.name = 'Revenue'
  label.position.y = 0.4
  answer.node.add(label)
  const pairs = [
    [0, 1],
    [1, 10],
    [10, 2],
    [2, 3],
    [0, 4],
    [1, 4],
    [2, 5],
    [3, 5],
    [0, 6],
    [3, 7],
    [4, 8],
    [5, 9],
    [8, 9],
    [6, 8],
    [7, 9],
    [4, 10],
    [5, 10],
    [4, center],
    [5, center],
    [10, center],
  ]
  const links = pairs.map(([a, b]) => {
    const line = stroke([points[a], points[b]], palette[a % 4], 0.48)
    constellation.add(line)
    return { line, endpoint: b }
  })
  const background = bloom(0xff5e1f, 7.4, 0.32)
  background.position.set(0, 0.45, -1.61)
  library.add(background)
  const orbit = dust(light ? 1500 : 5900, (i) => {
    const a = rng() * tau
    const id = i % points.length
    const node = points[id]
    const edge = points[(id + 1) % points.length]
    const radius = rng() ** 3 * 0.63
    const v = V(Math.cos(a) * radius, Math.sin(a) * radius * 0.8, (rng() - 0.5) * radius)
    const start = V((rng() - 0.5) * 5.6, 0.22 + rng() * 2.4, (rng() - 0.5) * 2.1)
    const end = node
      .clone()
      .lerp(edge, i % 5 === 0 ? rng() : 0)
      .add(v)
    return [start, end, palette[i % 4], 0.003 + 0.012 * rng() ** 3]
  })
  library.add(orbit.mesh)

  const pages = labels.map((_, i) => {
    const page = leaf(i)
    library.add(page.group)
    page.group.position.set((i - 1) * 2.04, -0.54, i === 1 ? 0.76 : 0.03)
    const source = points[[0, center, 3][i]]
    const trails = Array.from({ length: light ? 3 : 6 }, (_, j) => {
      const end = V(page.group.position.x - 0.48 + j * 0.17, 0.16 + 0.044 * j, page.group.position.z + 0.1)
      const curve = new T.QuadraticBezierCurve3(
        source,
        V((source.x + end.x) / 2 + 0.18 * j - 0.52, source.y + 0.38 - j * 0.028, 1.15 - j * 0.13),
        end,
      )
      const line = stroke(curve.getPoints(44), j % 2 ? 0xff7e34 : 0xffce96, 0.54)
      library.add(line)
      return line
    })
    return { ...page, trails }
  })
  const blank = stroke([V(-0.58, -0.25, 0.12), V(0.28, -0.25, 0.12)], 0xc84c10, 1)
  const nib = bloom(0xff4f0d, 0.48, 1)
  nib.position.set(0.28, -0.25, 0.12)
  const seal = new T.Mesh(
    new T.CylinderGeometry(0.167, 0.175, 0.045, 12),
    new T.MeshStandardMaterial({ color: 0x218762, roughness: 0.36, metalness: 0.17 }),
  )
  seal.rotation.x = Math.PI / 2
  seal.position.set(0.37, -0.556, 0.09)
  const check = stroke([V(0.285, -0.55, 0.12), V(0.35, -0.62, 0.12), V(0.475, -0.49, 0.12)], 0xf0fff7)
  pages[1].group.add(blank, nib, seal, check)
  const rings = Array.from({ length: 3 }, (_, i) => {
    const ring = stroke(
      arc((u) => V(0.34 * Math.cos(tau * u), 0.34 * Math.sin(tau * u), 0), 56),
      palette[i],
      0.88,
    )
    answer.node.add(ring)
    return ring
  })

  return {
    group,
    update({ p, time, compact, live, level }) {
      const answered = !!live?.events.some((e) => e.kind === 'answered' || e.kind === 'recalled')
      const approved = !!live?.events.some((e) => e.chapter === 3 && e.kind === 'approved')
      const product = (live?.events.filter((e) => e.chapter === 3 && e.kind === 'drafted').length ?? 0) > 1
      const gather = smooth(p, 0, 0.29)
      const lift = smooth(p, 0.72, 0.98)
      library.scale.setScalar(compact ? 0.88 : 1)
      library.rotation.y = 0.085 * Math.sin(time * 0.34)
      library.position.y = lift * 0.58
      orbit.phase.value = gather
      orbit.swirl.value = 0.08 * (1 - gather) + 0.014
      orbit.clock.value = 0.87 * time
      links.forEach(({ line, endpoint }) => {
        line.material.opacity = 0.57 * gather
        line.visible = endpoint !== center || answered
      })
      nodes.forEach(({ node, halo, gem }, i) => {
        node.scale.setScalar(0.08 + 0.92 * gather)
        halo.material.opacity = (0.74 + 0.25 * Math.sin(time * 1.3 + i) + 0.1 * level) * gather
        gem.rotation.set(time * 0.8 + i, time * 0.52 - i, 0)
      })
      answer.gem.material.color.setHex(answered ? 0xfff6d0 : 0xff8618)
      answer.halo.material.color.setHex(answered ? 0xffeac1 : 0xff650f)
      rings.forEach((ring, i) => {
        ring.rotation.set(0.65 * i + time * 0.53, i * 1.89 + time * 0.43, time * 0.68)
        ring.scale.setScalar(answered ? 0.72 : 1 + 0.1 * Math.sin(time * 3.3))
      })
      pages.forEach(({ group: page, sheet, trails }, i) => {
        const available = i === 0 || (i === 1 && answered) || (i === 2 && product)
        const show = smooth(p, 0.028 + i * 0.042, 0.23 + i * 0.04)
        page.position.y = -0.54 + 0.064 * Math.sin(time * 0.66 + i) - 0.61 * (1 - show)
        page.rotation.set(
          -0.08 + 0.06 * Math.cos(time * 0.57 + i),
          0.25 * (1 - i),
          0.11 * (1 - i) + 0.045 * Math.sin(time * 0.61 + i),
        )
        page.scale.setScalar((0.52 + 0.48 * show) * (available ? 1 : 0.9))
        sheet.material.color.setScalar(available ? 1 : 0.74)
        page.visible = i < 2 || product
        trails.forEach((line, j) => {
          line.geometry.setDrawRange(0, Math.round(45 * show * (available ? 1 : 0.46)))
          line.visible = page.visible
          line.material.opacity = 0.49 + 0.24 * Math.sin(time * 1.9 + j)
        })
      })
      blank.material.color.setHex(answered ? 0x755333 : 0xcc4d1a)
      nib.visible = !answered
      seal.visible = check.visible = approved
    },
  }
}
