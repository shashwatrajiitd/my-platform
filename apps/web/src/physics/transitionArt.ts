import * as T from 'three'
import { frames } from '@/play/hooks'
const { PI, cos, sin, exp, sqrt, abs } = Math,
  tau = PI * 2
type Point = [number, number, number]
function sample(kind: number, n: number) {
  let seed = 551149
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const gauss = () => rand() + rand() + rand() - 1.5
  const data = new Float32Array(n * 3)
  let x = 1,
    y = 0.9,
    z = 0.5
  const clusters: Point[] = Array.from({ length: 102 }, () => {
    const t = rand() * tau,
      h = rand() * 2 - 1,
      r = rand() ** 0.34 * 1.07
    return [r * sqrt(1 - h * h) * cos(t), r * h, r * sqrt(1 - h * h) * sin(t)]
  })
  const edges = clusters.flatMap((a) =>
    clusters
      .filter((b) => b !== a && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.47)
      .map((b) => [a, b]),
  )
  for (let i = 0; i < n; i++) {
    const u = rand() * 2 - 1,
      v = rand() * 2 - 1,
      t = rand() * tau
    let p: Point = [0, 0, 0]
    if (kind === 0) {
      const b = ((i % 17) - 8) / 8
      const a = u * 6.5 + b * 0.69
      p = [u * 1.19, 0.35 * (sin(a) + 0.54 * sin(2 * a) + 0.28 * sin(4 * a)) + b * 0.09, 0.46 * b]
    } else if (kind === 1) {
      const a = t,
        r = rand() ** 0.7 * 1.2,
        f = 12 * r - a * 2
      p = [r * cos(a), 0.54 * cos(f) * exp(-1.8 * r * r) * Math.min(r * 5, 1) + 0.18 * r * sin(a), r * sin(a)]
    } else if (kind === 2) {
      const k = i % 4
      const a = (Math.floor(rand() * 15) - 7) / 7,
        b = (Math.floor(rand() * 4) - 1.5) / 3
      const s = 1 + 0.45 * b
      p =
        k < 2
          ? [u * s * 0.9, a * s * 0.72, b]
          : k === 2
            ? [a * s * 0.9, u * s * 0.72, b]
            : [a * (1 + 0.22 * u) * 0.9, (i % 8 > 4 ? 1 : -1) * (1 + 0.22 * u) * 0.72, u * 0.5]
    } else if (kind === 3) {
      const a = (Math.floor(rand() * 33) - 16) / 16,
        r = Math.hypot(u, a)
      p = [i % 2 ? u : a, 0.28 - 0.34 / sqrt(0.056 + r * r), i % 2 ? a : u]
    } else if (kind === 4) {
      const dt = 0.004
      ;[x, y, z] = [x + dt * 10 * (y - x), y + dt * (x * (28 - z) - y), z + dt * (x * y - (8 * z) / 3)]
      p = [x * 0.051, (z - 25) * 0.04, y * 0.017]
    } else if (kind === 5) {
      const a = ((i % 36) / 36) * tau,
        b = t * 0.5,
        r = 0.33 + (0.59 * (i % 13)) / 13
      p = [
        r * cos(b) * cos(a) + 0.18 * cos(a * 3) + 0.22 * sin(a) * sin(b * 4 + a),
        r * sin(b) - 0.38 + 0.16 * cos(a * 5),
        r * cos(b) * sin(a) + 0.18 * sin(a * 3),
      ]
    } else if (kind === 6) {
      const a = i % 2 === 0 ? 0 : PI
      p =
        rand() < 0.26
          ? [i % 2 ? 0 : u, i % 2 ? v : 0, 0]
          : rand() < 0.5
            ? [0.69 * cos(t), 0.69 * sin(t), 0]
            : [0.69 * cos(a) + gauss() * 0.034, gauss() * 0.034, 0]
    } else if (kind === 7) {
      const b = i % 2 ? 0 : PI,
        r = rand() ** 3 * 0.24 + 0.17
      p = [0.47 * cos(b) + r * cos(t), r * sin(t), gauss() * 0.035]
    } else if (kind === 8) {
      let j = i
      for (let q = 0; q < 15; q++) {
        const a = j * 2.3999632,
          b = rand() * 2 - 1
        p = [sqrt(1 - b * b) * cos(a), b, sqrt(1 - b * b) * sin(a)]
        if (abs(sin(p[0] * 9 + 2 * cos(p[1] * 5)) + cos(p[1] * 11 - p[2] * 3) + sin(p[2] * 10)) < 0.29) break
        j += 313
      }
    } else if (kind === 9) {
      const [a, b] = edges[i % edges.length]
      const l = rand() ** 2,
        d = 0.013 + rand() ** 5 * 0.145
      for (let j = 0; j < 3; j++) p[j] = a[j] + (b[j] - a[j]) * l + gauss() * d
    } else {
      const k = i % 4,
        sizes = [4, 8, 11, 8, 3],
        l = rand() ** 4
      const node = (j: number) =>
        2 * (Math.floor(rand() * sizes[j]) / (sizes[j] - 1) - 0.5) * sqrt(sizes[j] / 11) * 0.87
      const a = node(k),
        b = node(k + 1)
      const spread = l < 0.025 ? 0.035 : 0.004
      p = [(k + l) * 0.51 - 1.02 + gauss() * spread, a * (1 - l) + b * l + gauss() * spread, gauss() * 0.022]
    }
    data.set(p, i * 3)
  }
  return data
}

export function passage(
  el: HTMLCanvasElement,
  state: { current: { index: number; percent: number; play: boolean } },
) {
  const gl = el.getContext('webgl2', { alpha: true })
  if (!gl) return
  const r = new T.WebGLRenderer({ canvas: el, context: gl, alpha: true })
  const geo = new T.BufferGeometry(),
    cam = new T.PerspectiveCamera(42, 1, 0.05, 12)
  cam.position.z = 3.65
  const a = new T.Color(),
    b = new T.Color()
  const uniforms = {
    phase: { value: 0 },
    time: { value: 0 },
    amount: { value: 0 },
    first: { value: a },
    second: { value: b },
    dpi: { value: 1 },
  }
  const material = new T.ShaderMaterial({
    transparent: true,
    premultipliedAlpha: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms,
    vertexShader: `attribute vec3 dest;
 uniform vec3 first,second;
 uniform float time,phase,amount,dpi;
 varying vec3 tint;
 void main(){
 float i=float(gl_VertexID);
 float p=smoothstep(.13,.83,phase+.115*sin(3.04*i));
 vec3 d=mix(position,dest,p);
 float h=4.*p*(1.-p);
 d+=.23*h*vec3(sin(.53*i+time),cos(.03*i+time),sin(.24*i-time));
 if(amount==3.){float t=phase*5.+time*.38;d.xy=mat2(cos(t),sin(t),-sin(t),cos(t))*d.xy*(1.-phase*.14);}
 if(amount<2.)d.y+=sin(7.*d.x+time)*.017;
 vec4 mv=modelViewMatrix*vec4(d,1.);
 gl_Position=projectionMatrix*mv;
 float size=fract(i*.617);
 gl_PointSize=clamp(dpi*pow(size,3.)*5.3*3.5/-mv.z+dpi*1.38,1.,9.);
 tint=mix(first,second,p)*(.71+.22*sin(3.*d.x+5.*d.y+i))*(1.-h*.28);
 tint+=vec3(.33)*step(.992,size);
 }`,
    fragmentShader: `varying vec3 tint;void main(){vec2 c=gl_PointCoord-.5;float r=dot(c,c);float light=exp(-r*21.)+.24*exp(-r*9.);gl_FragColor=vec4(tint*light,.34*light);}`,
  })
  const mesh = new T.Points(geo, material)
  mesh.frustumCulled = false
  let idx = -1,
    t = 0,
    pt = -1,
    w = 0,
    h = 0,
    prev = 0
  const stop = frames((time, dt) => {
    const { index, percent, play } = state.current
    if (
      !el.clientWidth ||
      (!play && pt === percent && idx === index && w === el.clientWidth && h === el.clientHeight)
    )
      return
    if (play) t += dt
    if (time - prev < 0.026 && idx === index && pt === percent) return
    prev = time
    pt = percent
    if (el.clientWidth !== w || el.clientHeight !== h) {
      w = el.clientWidth
      h = el.clientHeight
      uniforms.dpi.value = Math.min(devicePixelRatio, 1.7) * Math.min(1.15, Math.max(0.7, w / 800))
      r.setPixelRatio(Math.min(devicePixelRatio, 1.7))
      r.setSize(w, h, false)
      cam.aspect = w / h
      cam.position.z = 3.6 / Math.min(1, cam.aspect)
      cam.updateProjectionMatrix()
    }
    if (index !== idx) {
      idx = index
      const n = 28000,
        base = index === 5 ? 9 : index * 2
      geo.dispose()
      geo.setAttribute('position', new T.BufferAttribute(sample(base, n), 3))
      geo.setAttribute('dest', new T.BufferAttribute(sample(base + 1, n), 3))
      a.set(['#ffb265', '#fa8bed', '#63ddff', '#ffd78a', '#66e5ad', '#b799ff'][index])
      b.set(['#70caff', '#ffb070', '#ff8048', '#6bafff', '#b799ff', '#ff7854'][index])
    }
    uniforms.phase.value = percent
    uniforms.amount.value = idx
    uniforms.time.value = t
    mesh.rotation.set(
      (index === 1 ? 0.28 : 0.16) + Math.sin(t * 0.25) * 0.13,
      (index > 3 && index !== 5 ? 0.68 : 0.32) * Math.cos(t * 0.28),
      -0.13 * Math.cos(t * 0.37),
    )
    r.render(mesh, cam)
  })
  return () => {
    stop()
    geo.dispose()
    material.dispose()
    r.dispose()
  }
}
