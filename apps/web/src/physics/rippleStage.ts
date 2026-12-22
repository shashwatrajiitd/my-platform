import * as T from 'three'
import { chapterScene, clamp, smooth } from '../math/chaosStage'
import { gridVertex, gridFragment, blackHole, starsVertex, starsFragment } from './rippleShaders'
import { plungeAt, peakAt, response, type Binary, type Signal } from './rippleSignal'

export type Monitor = {
  binary: Binary
  signal: Signal
  cross: boolean
  detector: boolean
  angle: number
  speed: number
  paused: boolean
  playing: boolean
  seek: { to: number }
  audio: () => number | null
  echo: (p: number) => void
}
const planeVertex =
  'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
const add = { transparent: true, blending: T.AdditiveBlending, depthWrite: false }
const tau = Math.PI * 2

function drawDetector(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  signal: number,
  angle: number,
  cross: boolean,
  t: number,
) {
  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#030713de'
  ctx.fillRect(0, 0, w, h)
  const radius = Math.min(w * 0.34, h * 0.315)
  const x = w / 2,
    y = h * 0.46
  const step = radius / 8
  ctx.lineWidth = 0.7
  ctx.strokeStyle = '#5fbaff32'
  ctx.beginPath()
  for (let i = -10; i <= 10; i++) {
    const a = i * step,
      b = step * 10
    ctx.moveTo(x + a, y - b)
    ctx.lineTo(x + a, y + b)
    ctx.moveTo(x - b, y + a)
    ctx.lineTo(x + b, y + a)
  }
  ctx.stroke()
  // A ring of freely falling test particles visualizes the two transverse modes.
  const e = signal * 0.18
  for (let i = 0; i < 68; i++) {
    const u = Math.cos((tau * i) / 68) * radius,
      v = Math.sin((tau * i) / 68) * radius
    ctx.fillStyle = '#7adcff'
    ctx.beginPath()
    ctx.arc(x + u + (cross ? v : u) * e, y - v - (cross ? u : -v) * e, 1.6, 0, tau)
    ctx.fill()
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((-Math.PI * angle) / 180)
  const differential = signal * (cross ? Math.sin((angle * Math.PI) / 90) : Math.cos((angle * Math.PI) / 90))
  for (let arm = 0; arm < 2; arm++) {
    const size = radius * (1 + (arm ? -1 : 1) * 0.18 * differential)
    ctx.shadowColor = '#fa7d31'
    ctx.shadowBlur = 12
    ctx.lineWidth = 3
    ctx.strokeStyle = '#ffd770'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(size, 0)
    ctx.stroke()
    ctx.fillStyle = 'white'
    ctx.fillRect(size - 2, -9, 4, 18)
    for (let j = 0; j < 6; j++) ctx.fillRect(size * ((t * 2 + j / 6) % 1), -2, 5, 4)
    ctx.rotate(-Math.PI / 2)
  }
  ctx.restore()
  ctx.fillStyle = 'white'
  ctx.fillRect(x - 4, y - 4, 8, 8)
  ctx.font = '12px Plex, monospace'
  ctx.textAlign = 'center'
  ctx.fillText('4 km × 4 km  /  ' + angle + '°', x, y + radius + 22)
}

export function mountRipples(
  canvas: HTMLCanvasElement,
  display: HTMLCanvasElement,
  graph: HTMLCanvasElement,
  caption: HTMLSpanElement,
  read: () => Monitor,
) {
  const stage = chapterScene(canvas)
  if (!stage) {
    caption.textContent = 'WebGL 2 is required for this scene.'
    return
  }
  const { scene, camera, renderer } = stage
  const stars = new Float32Array(5800 * 3),
    color = stars.slice(),
    diameter = new Float32Array(5800)
  for (let i = 0; i < 5800; i++) {
    stars.set([(Math.random() - 0.5) * 15, (Math.random() - 0.5) * 11, -2 - Math.random() * 6], i * 3)
    const br = 0.14 + 0.74 * Math.random() ** 4
    color.set([0.62 * br, 0.77 * br, br], i * 3)
    diameter[i] = 1 + 4 * Math.random() ** 6
  }
  const bg = new T.BufferGeometry()
  bg.setAttribute('position', new T.BufferAttribute(stars, 3))
  bg.setAttribute('tint', new T.BufferAttribute(color, 3))
  bg.setAttribute('diameter', new T.BufferAttribute(diameter, 1))
  scene.add(
    new T.Points(
      bg,
      new T.ShaderMaterial({ ...add, vertexShader: starsVertex, fragmentShader: starsFragment }),
    ),
  )
  const group = new T.Group()
  scene.add(group)
  const coefficients = new Float32Array(4096 * 4)
  const texture = new T.DataTexture(coefficients, 4096, 1, T.RGBAFormat, T.FloatType)
  if (stage.gl.getExtension('OES_texture_float_linear'))
    texture.minFilter = texture.magFilter = T.LinearFilter
  const uniforms = {
    holes: { value: new T.Vector4() },
    strength: { value: new T.Vector2() },
    train: { value: texture },
    progress: { value: 0 },
    polar: { value: 0 },
    burst: { value: 0 },
  }
  const grid = new T.Mesh(
    new T.PlaneGeometry(10, 10, 352, 352),
    new T.ShaderMaterial({
      uniforms,
      ...add,
      side: T.DoubleSide,
      vertexShader: gridVertex,
      fragmentShader: gridFragment,
    }),
  )
  grid.renderOrder = 1
  group.add(grid)
  const geometry = new T.PlaneGeometry(2, 2)
  const pair = [0, 1].map((i) => {
    const hole = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: planeVertex,
        fragmentShader: blackHole,
        uniforms: { time: { value: 0 }, shake: { value: 0 }, phase: { value: 0 } },
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
      }),
    )
    hole.renderOrder = 5 + i
    group.add(hole)
    return hole
  })
  // Fading orbital trails sample earlier orbital phases, not screen-space blur.
  const trails = pair.map(() => {
    const geo = new T.BufferGeometry(),
      count = 1600
    const pos = new T.BufferAttribute(new Float32Array(count * 3), 3)
    const tint = new Float32Array(count * 3),
      sz = new Float32Array(count)
    const jitter = Array.from({ length: count }, () => Math.random() - 0.5)
    for (let j = 0; j < count; j++) {
      const a = (1 - j / count) ** 2 * (jitter[j] + 0.5)
      tint.set([a, a * 0.38, a * 0.06], 3 * j)
      sz[j] = 2 + 5 * Math.random()
    }
    geo.setAttribute('position', pos)
    geo.setAttribute('tint', new T.BufferAttribute(tint, 3))
    geo.setAttribute('diameter', new T.BufferAttribute(sz, 1))
    const line = new T.Points(
      geo,
      new T.ShaderMaterial({ ...add, vertexShader: starsVertex, fragmentShader: starsFragment }),
    )
    line.frustumCulled = false
    line.renderOrder = 2
    group.add(line)
    return { line, pos, count, jitter }
  })
  const hud = display.getContext('2d')!,
    trace = graph.getContext('2d')!
  let current: Signal | undefined,
    marker: Monitor['seek'] | undefined,
    p = 0,
    tilt = 0.9,
    azimuth = 0.12,
    x = 0,
    y = 0,
    elapsed = 0
  let clean = false
  canvas.onpointerdown = (e) => {
    x = e.clientX
    y = e.clientY
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    azimuth += (e.clientX - x) * 0.008
    tilt = clamp(tilt + (e.clientY - y) * 0.006, 0.12, 1.24)
    x = e.clientX
    y = e.clientY
  }
  stage.animate((dt, aspect) => {
    const ui = read(),
      { binary, signal, cross, angle, paused, playing, detector } = ui
    if (current !== signal) {
      for (let j = 0; j < 4096; j++) {
        const h = signal.frame((j / 4095) * 1.5 - 0.5)
        coefficients.set([h.plus, h.cross, h.envelope, 1], j * 4)
      }
      texture.needsUpdate = true
      current = signal
    }
    if (ui.seek !== marker) {
      p = ui.seek.to
      marker = ui.seek
    }
    const audio = ui.audio()
    if (audio !== null) p = signal.timeToMovie(Math.min(signal.duration, audio))
    else if (!paused && playing) {
      p = (p + (dt * ui.speed) / 14) % 1.09
    }
    const fraction = Math.min(1, p)
    const h = signal.frame(fraction)
    ui.echo(fraction)
    if (!paused && playing) elapsed += dt
    const collapse = smooth((fraction - plungeAt) / (peakAt - plungeAt))
    const az = h.phase / 2
    const distance = (1.5 * h.radius) / 12
    const amplitude = fraction < peakAt ? 0 : h.envelope
    const flash = Math.exp(-Math.abs(fraction - peakAt) * 62)
    const masses = [binary.primary / signal.total, binary.secondary / signal.total]
    group.rotation.set(tilt, 0, azimuth + 0.08 * Math.sin(elapsed * 0.29), 'XYZ')
    camera.position.z = 4.35 / Math.min(1, aspect * 1.06)
    group.position.y = 0.05
    uniforms.progress.value = fraction
    uniforms.polar.value = Number(cross)
    uniforms.burst.value = flash
    uniforms.strength.value.set(
      0.51 * masses[0] + 0.14 + 0.19 * collapse,
      (0.51 * masses[1] + 0.14) * (1 - collapse),
    )
    for (let i = 0; i < 2; i++) {
      const signed = i === 0 ? masses[1] : -masses[0]
      const at = distance * signed
      const px = at * Math.cos(az),
        py = at * Math.sin(az)
      const sun = pair[i]
      sun.position.set(px, py, 0.056)
      sun.quaternion.copy(group.quaternion).invert()
      const radius = (0.3 + 0.48 * masses[i]) * (i === 0 ? 1 + collapse * 0.32 : 1 - collapse)
      sun.scale.setScalar(radius * (1 + 0.055 * amplitude * Math.sin(h.phase) + flash * 0.32))
      sun.visible = radius > 0.001
      const light = sun.material.uniforms
      light.phase.value = az + Math.PI * i
      light.time.value = elapsed
      light.shake.value = amplitude
      uniforms.holes.value.setComponent(i * 2, px)
      uniforms.holes.value.setComponent(i * 2 + 1, py)
      const { pos, line, count, jitter } = trails[i]
      line.visible = collapse < 0.99
      if (line.visible) {
        for (let j = 0; j < count; j++) {
          const u = j / count,
            back = az - 3.55 * u
          const r = at * (1 + 0.12 * u * (1 + collapse)) + jitter[j] * (0.045 + 0.29 * u * u)
          pos.setXYZ(j, r * Math.cos(back), r * Math.sin(back), 0.011)
        }
        pos.needsUpdate = true
      }
    }
    const width = canvas.clientWidth,
      height = canvas.clientHeight,
      dpr = renderer.getPixelRatio()
    if (display.width !== canvas.width || display.height !== canvas.height) {
      display.width = canvas.width
      display.height = canvas.height
      hud.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const raw = cross ? h.cross : h.plus
    if (detector) {
      drawDetector(hud, width, height, raw, angle, cross, signal.movieToTime(fraction) * 15)
      clean = false
    } else if (!clean) {
      hud.clearRect(0, 0, width, height)
      clean = true
    }
    const w = graph.clientWidth,
      hgt = graph.clientHeight
    if (graph.width !== Math.round(w * dpr) || graph.height !== Math.round(hgt * dpr)) {
      graph.width = Math.round(w * dpr)
      graph.height = Math.round(hgt * dpr)
      trace.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    trace.clearRect(0, 0, w, hgt)
    trace.beginPath()
    for (let j = 0; j <= w * 1.5; j++) {
      const t = j / (w * 1.5),
        sample = signal.frame(t)
      const strength = detector ? response(sample, angle, cross) : cross ? sample.cross : sample.plus
      trace.lineTo(t * w, hgt * (0.5 - strength * 0.45))
    }
    trace.strokeStyle = '#7892bc80'
    trace.lineWidth = 1.2
    trace.stroke()
    trace.save()
    const clip = new Path2D()
    clip.rect(0, 0, fraction * w, hgt)
    trace.clip(clip)
    trace.strokeStyle = '#f5b966'
    trace.stroke()
    trace.restore()
    trace.fillStyle = 'white'
    trace.fillRect(fraction * w, 0, 1.2, hgt)
    const label = detector
      ? 'LIGO · ΔL/L ' + response(h, angle, cross).toFixed(3) + ' (relative)'
      : fraction < plungeAt
        ? 'Inspiral'
        : fraction < peakAt
          ? 'Merger'
          : 'Ringdown'
    const text = label + ' · ' + Math.round(h.hz) + ' Hz · ' + (cross ? '×' : '+')
    if (caption.textContent !== text) caption.textContent = text
  })
  return () => {
    texture.dispose()
    stage.dispose()
  }
}
