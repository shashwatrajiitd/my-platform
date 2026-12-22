import { audioLevel } from '../audio/Music'
export type Settings = {
  speed: number
  zoom: number
  spread: number
  suspended: boolean
  hue: number
  reset: number
}
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Line,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'

// Each vertex stores coordinates in the moving cross section of a closed curve.
// Deform in the vertex shader so no particle buffers cross the bus mid-frame.
const vertexShader = /* glsl */ `
  attribute vec3 noise;
  uniform float clock, scale, phase, spread, pulse, hue;
  uniform int shape;
  varying vec4 tint;

  vec3 path(float t) {
    if (shape == 0) return vec3(
      0.92 * (sin(t) + 2. * sin(2. * t)),
      0.82 * (cos(t) - 2. * cos(2. * t)) + .15,
      -1.12 * sin(3. * t)
    );
    if (shape == 1) return vec3(
      2.38 * cos(t), 1.38 * sin(2. * t), 1.45 * sin(t)
    );
    return vec3(1.95 * cos(t), 1.95 * sin(t), 1.12 * cos(4. * t));
  }
  void main(){
    float t = position.x + clock * .105;
    float a = position.y;
    float r = position.z;
    #ifdef DUST
      vec3 p = position + .12 * vec3(sin(clock*.24+a),cos(clock*.15+t),0.);
      float spark = pow(noise.x, 5.);
      vec3 col = mix(vec3(.68,.76,.94),vec3(1.,.29,.07),step(.58,noise.y));
      tint = vec4(col, (.24+.75*spark)*(.78+.22*sin(clock+noise.z*39.)));
      gl_PointSize = (1. + spark*2.6)*scale;
    #else
      vec3 center = path(t);
      vec3 tangent = normalize(path(t+.002)-path(t-.002));
      vec3 axis = normalize(cross(tangent,vec3(0.,0.,1.)));
      vec3 up = cross(axis,tangent);
      float wave = t * 3. + sin(2. * t + .18*clock) + .12*clock;
      float twist = 2.*t + .75*sin(wave) + .16*clock;
      float angle = a + 2.*t + .6*sin(wave+a*2.) + .1*clock;
      float breadth = .81 + .19*cos(wave + a*2.);
      vec2 local = vec2(cos(angle), sin(angle) * .69) * r * breadth;
      local *= mat2(cos(twist),sin(twist),-sin(twist),cos(twist));
      vec3 p = center + (spread+.15*pulse)*(local.x*axis + local.y*up);
      #ifdef WIRE
        p += phase * 2. * vec3(sin(a),cos(a),sin(t+a));
      #else
        p += phase * (noise-.5) * 4.2;
      #endif
      float depth = smoothstep(-1.35,1.4,p.z);
      float glow = pow(.5+.5*sin(t*5. + a*2. + clock*.19),3.);
      float ember = smoothstep(.19,.78,sin(t*3.+a*.4+.35*sin(clock*.21)) + .36*cos(a*4.+t*3.));
      vec3 ice = mix(vec3(.32,.42,.60),vec3(1.,.98,.94),.30+.7*depth);
      vec3 fire = mix(vec3(1.,.115,.012),vec3(1.,.44,.12),glow);
      vec3 col = mix(ice,fire,ember);
      float light = (.085+.915*depth) * (.31+.69*glow+.36*pulse);
      #ifdef WIRE
        tint = vec4(col, (.26+.61*noise.y)*light);
      #else
        float spark = pow(noise.y, 9.);
        float size = (.96+1.88*spark+.46*depth);
        float bloom = step(.925,noise.z);
        gl_PointSize = mix(size,22.,bloom) * scale;
        tint = vec4(col, mix((.62+1.22*spark)*light*(.52+noise.x),.032*light,bloom));
      #endif
    #endif
    if (hue == 1.) tint.rgb = tint.bgr;
    if (hue == 2.) tint.rgb = tint.brg;
    if (hue == 3.) tint.rgb = vec3(dot(tint.rgb,vec3(.35,.45,.2)));
    tint.a *= 1.-phase;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
  }
`
const fragmentShader = /* glsl */ `
  varying vec4 tint;
  void main() {
    #ifdef WIRE
      gl_FragColor = tint;
    #else
      float d = length(gl_PointCoord - .5);
      gl_FragColor = vec4(tint.rgb,tint.a*(1.-smoothstep(.06,.5,d)));
    #endif
  }
`

export function createField(canvas: HTMLCanvasElement, index: number) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  const camera = new PerspectiveCamera(43, 1, 0.1, 40)
  camera.position.z = 10
  const scene = new Scene()
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const small = canvas.clientWidth < 680
  const uniforms = {
    clock: { value: 0 },
    scale: { value: 1 },
    shape: { value: index },
    phase: { value: 0 },
    spread: { value: 1 },
    pulse: { value: 0 },
    hue: { value: 0 },
  }

  // Deterministically seeded filaments keep the poster and live render aligned.
  let seed = 921
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  function layer(kind: 'WIRE' | 'DUST' | 'SILK', strands: number, steps: number) {
    const geometry = new BufferGeometry()
    const position = new Float32Array(strands * steps * 3)
    const noise = new Float32Array(position.length)
    for (let j = 0, i = 0; j < strands; j++) {
      const a = random() * Math.PI * 2
      const r = (0.38 + random() * 0.78) * (j % 13 ? 1 : 1.7)
      const intensity = random()
      const spread = random() ** 4 * 0.32
      for (let k = 0; k < steps; k++, i += 3) {
        if (kind === 'DUST') {
          position[i] = (random() - 0.5) * 11
          position[i + 1] = (random() - 0.5) * 10
          position[i + 2] = (random() - 0.5) * 7
        } else if (kind === 'WIRE') {
          position[i] = (k / (steps - 1)) * Math.PI * 2
          position[i + 1] = a
          position[i + 2] = r
        } else {
          position[i] = random() * Math.PI * 2
          position[i + 1] = a + (random() - 0.5) * spread
          position[i + 2] = r + (random() - 0.5) * spread
        }
        noise[i] = random()
        noise[i + 1] = kind === 'WIRE' ? intensity : random()
        noise[i + 2] = random()
      }
    }
    geometry.setAttribute('position', new BufferAttribute(position, 3))
    geometry.setAttribute('noise', new BufferAttribute(noise, 3))
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      defines: { [kind]: 1 },
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    })
    if (kind === 'WIRE') {
      // Primitive restart joins all the independent line strips in one draw call.
      const indices = new Uint32Array(strands * (steps + 1))
      for (let i = 0; i < indices.length; i++)
        indices[i] = i % (steps + 1) === steps ? 0xffffffff : i - Math.floor(i / (steps + 1))
      geometry.setIndex(new BufferAttribute(indices, 1))
    }
    const mesh = kind === 'WIRE' ? new Line(geometry, material) : new Points(geometry, material)
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }

  const silk = layer('SILK', small ? 460 : 850, small ? 280 : 380)
  const lines = layer('WIRE', small ? 90 : 170, 400)
  const dust = layer('DUST', 1, small ? 1600 : 3600)
  const rotation = { x: 0, y: 0 },
    target = { x: 0, y: 0 },
    velocity = { x: 0, y: 0 }
  let dx = 0,
    dy = 0,
    drag: PointerEvent | null = null
  let frame = 0,
    last = 0,
    visible = false,
    slow = 0,
    quality = 1
  let speed = 1,
    zoom = 1,
    suspended = false,
    lost = false,
    reset = 0
  const hero = canvas.closest('section')!
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const ratio = Math.min(devicePixelRatio, 2, 1750 / Math.max(w, h)) * quality
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    uniforms.scale.value = ratio * Math.pow(h / 840, 0.46) * (small ? 1.14 : 1)
    requestFrame()
  }
  function requestFrame() {
    if (visible && !suspended && !lost && !frame && !document.hidden) frame = requestAnimationFrame(render)
  }
  function render(now: number) {
    frame = 0
    if (!visible || suspended || lost || document.hidden) return
    const dt = Math.min((now - last) / 1000, 0.035)
    if (last && now - last > 29 && quality > 0.72 && !motion.matches && ++slow > 42) {
      quality = 0.7
      resize()
    }
    last = now
    const progress = motion.matches ? 0 : Math.max(0, -hero.getBoundingClientRect().top / hero.offsetHeight)
    const changing = index !== uniforms.shape.value
    const mix = uniforms.phase
    mix.value = motion.matches ? 0 : Math.min(1, Math.max(0, mix.value + (changing ? 3 : -2) * dt))
    if (mix.value >= 1 || motion.matches) uniforms.shape.value = index
    if (!motion.matches) uniforms.clock.value += dt * speed
    uniforms.pulse.value = motion.matches ? 0 : audioLevel()
    const time = uniforms.clock.value
    for (const axis of ['x', 'y'] as const) {
      velocity[axis] += (target[axis] - rotation[axis]) * dt * 65
      velocity[axis] *= Math.exp(-11 * dt)
      rotation[axis] = motion.matches ? target[axis] : rotation[axis] + velocity[axis] * dt
    }
    silk.rotation.set(
      0.12 + 0.13 * Math.sin(time * 0.23) + rotation.x + progress * 0.85,
      -0.17 + 0.21 * Math.sin(time * 0.18) + rotation.y + progress * 1.32,
      0.81 + 0.12 * Math.sin(time * 0.16) + progress * 0.44,
    )
    lines.rotation.copy(silk.rotation)
    dust.rotation.set(rotation.x * 0.26, rotation.y * 0.26, time * 0.009)
    camera.position.z = 10 / zoom - progress * 3
    renderer.render(scene, camera)
    canvas.classList.add('live')
    if (
      !motion.matches &&
      (speed ||
        mix.value > 0 ||
        changing ||
        Math.abs(rotation.x - target.x) + Math.abs(rotation.y - target.y) > 0.0001)
    )
      requestFrame()
  }
  function rotate(x: number, y: number) {
    dx += x
    dy += y
    target.x = dx
    target.y = dy
    requestFrame()
  }
  function resetView() {
    target.x = target.y = dx = dy = velocity.x = velocity.y = 0
    uniforms.clock.value = 0
  }
  function move(e: PointerEvent) {
    if (!visible || suspended) return
    if (motion.matches && !drag) return
    requestFrame()
    if (drag) {
      dx += (e.clientY - drag.clientY) * 0.008
      dy += (e.clientX - drag.clientX) * 0.008
      drag = e
    }
    target.x = dx + (e.clientY / innerHeight - 0.5) * 0.38
    target.y = dy + (e.clientX / innerWidth - 0.5) * 0.55
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary) return
    drag = e
    canvas.setPointerCapture(e.pointerId)
  }
  function release() {
    drag = null
  }
  function loss() {
    lost = true
    canvas.classList.remove('live')
  }
  function restore() {
    lost = false
    requestFrame()
  }
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    requestFrame()
  })
  const bounds = new ResizeObserver(resize)
  viewport.observe(hero)
  bounds.observe(canvas)
  window.addEventListener('pointermove', move)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('lostpointercapture', release)
  canvas.addEventListener('webglcontextlost', loss)
  canvas.addEventListener('webglcontextrestored', restore)
  document.addEventListener('visibilitychange', requestFrame)
  motion.addEventListener('change', requestFrame)
  resize()
  return {
    configure(options: Settings) {
      if (options.reset !== reset) {
        reset = options.reset
        resetView()
      }
      suspended = options.suspended
      uniforms.hue.value = options.hue
      speed = options.speed
      zoom = options.zoom
      uniforms.spread.value = options.spread
      requestFrame()
    },
    rotate,
    save(name: string) {
      // Read immediately after drawing. No need to retain a GPU buffer on every frame.
      renderer.render(scene, camera)
      const image = document.createElement('canvas')
      image.width = canvas.width
      image.height = canvas.height
      const ctx = image.getContext('2d')!
      ctx.fillStyle = '#070709'
      ctx.fillRect(0, 0, image.width, image.height)
      ctx.drawImage(canvas, 0, 0)
      image.toBlob((blob) => {
        if (!blob) return
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = name + '.png'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 3000)
      })
    },
    select(next: number) {
      index = next
      resetView()
      requestFrame()
    },
    destroy() {
      cancelAnimationFrame(frame)
      viewport.disconnect()
      bounds.disconnect()
      motion.removeEventListener('change', requestFrame)
      document.removeEventListener('visibilitychange', requestFrame)
      window.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('lostpointercapture', release)
      canvas.removeEventListener('webglcontextlost', loss)
      canvas.removeEventListener('webglcontextrestored', restore)
      for (const mesh of [silk, lines, dust]) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      renderer.dispose()
    },
  }
}
