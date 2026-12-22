import Glow from './Glow'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as T from 'three'
import { rk4, systems, type Point3 } from './chaosMath'

const { cos, sin, PI, exp, sqrt, abs } = Math
const tau = 2 * PI
const vertexShader = `
uniform float dpi,point,clock;
attribute vec3 tone;
attribute float weight;
varying vec3 pigment;
varying float blur;
void main() {
 vec4 mv=modelViewMatrix*vec4(position,1.);
 float diameter=point*weight;
 // The focal plane is the world origin, 750 units down the camera's negative z axis.
 float defocus=smoothstep(50.,285.,abs(mv.z+750.));
 blur=mix(.58,1.,defocus);
 gl_PointSize=clamp(dpi*(diameter+mix(2.15,4.2,defocus)),1.,22.);
 pigment=tone*(.87+.20*sin(clock*2.+position.y*29.+weight*33.))/mix(1.78,5.1,defocus);
 gl_Position=projectionMatrix*mv;
}`
const fragmentShader = `
varying vec3 pigment;
varying float blur;
void main(){
 vec2 p=gl_PointCoord-.5;
 float d=dot(p,p);
 float glow=exp(-d*(30.-blur*18.))+.15*exp(-d*11.);
 gl_FragColor=vec4(pigment*glow,glow);
}`
type Tuple = [number, number, number]
const colors = [
  [
    [0.19, 0.08, 0.82],
    [0.78, 0.29, 1.2],
  ],
  [
    [1.35, 0.57, 0.09],
    [1, 0.91, 0.6],
  ],
  [
    [0.08, 0.56, 0.78],
    [1, 0.29, 0.06],
  ],
  [
    [0.96, 0.65, 0.26],
    [1.23, 1.04, 0.7],
  ],
  [
    [0.52, 0.06, 0.99],
    [1, 0.35, 0.58],
  ],
  [
    [0.05, 0.69, 0.56],
    [0.63, 1.03, 0.5],
  ],
]
function sculpture(index: number) {
  const data: number[] = [],
    light: number[] = [],
    size: number[] = []
  let seed = 6594
  const random = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
  function put(x: number, y: number, z: number, h: number, k: number, w = 1) {
    const [a, b] = colors[index]
    data.push(x, y, z)
    size.push(w)
    for (let j = 0; j < 3; j++) light.push(k * (a[j] + (b[j] - a[j]) * h))
  }
  if (index === 0) {
    for (let i = 0; i < 83000; i++) {
      const a = random() * 3.16 - 2.14,
        b = random() * 2.34 - 1.17
      let x = 0,
        y = 0,
        n = 0
      while (n < 69 && x * x + y * y < 16) {
        const u = x * x - y * y + a
        y = 2 * x * y + b
        x = u
        n++
      }
      if (n >= 69 || n < 5) continue
      const u = n - Math.log2(Math.log2(x * x + y * y)) * 0.67
      const h = 0.5 + 0.5 * cos(u * 2)
      put((a + 0.69) * 0.77, b * 0.77, 0.018 * n, h, 0.23 + 0.67 * h * h, 1 + random() * 1.12)
    }
  } else if (index === 1) {
    // An Ulam spiral raised into a shallow disc. Each post marks a prime.
    const sieve = new Uint8Array(22501)
    let x = 0,
      y = 0,
      dx = 1,
      dy = 0
    for (let i = 1; i < 22500; i++) {
      if (!sieve[i] && i > 1) {
        for (let j = i * i; j < sieve.length; j += i) sieve[j] = 1
        const a = x / 72,
          b = y / 72,
          r = Math.hypot(a, b)
        if (r < 1.04) {
          const z = 0.21 * cos(r * 10) + 0.13 * sin(3 * a + b * 4) + 0.55 * exp(-r * r * 10)
          for (let j = 0; j < 6; j++)
            put(a, b, z - j * 0.026, j / 6, (1 - j * 0.14) * (0.39 + random() * 0.49), j === 0 ? 2.1 : 1.12)
        }
      }
      x += dx
      y += dy
      if ((x === y && x > 0) || (x === -y && x < 0) || (x === y && x < 0) || (x === 1 - y && x > 0)) {
        const tmp = dx
        dx = -dy
        dy = tmp
      }
    }
  } else if (index === 2) {
    let p: Point3 = [0, 1, 1]
    for (let i = 0; i < 20200; i++) {
      p = rk4(systems[0], [10, 28, 8 / 3], p)
      if (i > 200)
        put(
          p[0] / 21,
          (p[2] - 24) / 21,
          p[1] / 28,
          0.45 - 0.43 * Math.tanh(p[0] / 5),
          0.27 + 0.15 * random(),
          1 + random() * 0.65,
        )
    }
  } else if (index === 3) {
    for (let j = 0; j < 53; j++)
      for (let i = 0; i < 370; i++) {
        const t = (i * tau) / 370,
          u = (j * tau) / 53
        put(
          0.66 * cos(t) + 0.37 * cos(t * 4 + u),
          0.66 * sin(t) + 0.37 * sin(t * 4 + u),
          0.37 * sin(t * 3 + u),
          0.5 + 0.5 * cos(t * 4 + u),
          j % 6 ? 0.22 : 0.7,
          j % 6 ? 1.25 : 2.05,
        )
      }
  } else if (index === 4) {
    for (let j = 0; j < 87; j++)
      for (let i = 0; i < 242; i++) {
        const t = (i * tau) / 242,
          u = (j * tau) / 87,
          d = 1 - 0.57 * sin(t + u)
        put(
          (0.58 * cos(t)) / d,
          (0.58 * sin(t)) / d,
          (0.41 * cos(t + u)) / d,
          0.5 + 0.5 * cos(u),
          0.33 + 0.18 * sin(t * 3 + u),
          1 + random() * 0.85,
        )
      }
  } else {
    for (let i = 0; i < 58000; i++) {
      const h = 1 - (2 * i) / 58000,
        a = i * 2.39996322973
      const x = cos(a) * sqrt(1 - h * h),
        z = sin(a) * sqrt(1 - h * h)
      const u = 11 * x + 2 * sin(h * 7 + z),
        v = 11 * h + 1.8 * cos(z * 8 + x),
        w = 11 * z + 2 * sin(x * 8 + h)
      const g = sin(u) * cos(v) + sin(v) * cos(w) + sin(w) * cos(u)
      if (abs(g) > 0.77) continue
      const r = 0.79 + 0.126 * (1 - g * g)
      put(r * x, r * h, r * z, abs(g), (0.13 + 0.64 * abs(g)) * (0.6 + z * 0.38), 1.56)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(data, 3))
  geo.setAttribute('tone', new T.Float32BufferAttribute(light, 3))
  geo.setAttribute('weight', new T.Float32BufferAttribute(size, 1))
  return geo
}
function dust() {
  const p = [],
    s = [],
    colors = []
  for (let i = 0; i < 3500; i++) {
    const bright = Math.random() ** 4
    p.push(Math.random() * 1.3 - 0.65, Math.random() * 1.3 - 0.65, (Math.random() - 0.5) * 800)
    s.push(1 + bright * 3)
    colors.push(0.12 + 0.62 * bright, 0.1 + 0.62 * bright, 0.23 + 0.63 * bright)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('tone', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('weight', new T.Float32BufferAttribute(s, 1))
  return geo
}
const desktop = [
  [0.24, 0.21],
  [0.76, 0.21],
  [0.11, 0.51],
  [0.89, 0.51],
  [0.23, 0.81],
  [0.77, 0.81],
]
const mobile = [
  [0.21, 0.22],
  [0.79, 0.22],
  [0.06, 0.51],
  [0.94, 0.51],
  [0.21, 0.79],
  [0.79, 0.79],
]
const phone = [
  [0.16, 0.28],
  [0.5, 0.18],
  [0.84, 0.28],
  [0.16, 0.713],
  [0.5, 0.803],
  [0.84, 0.713],
]
const tilt = [
  [0.25, -0.42, 0.36],
  [-1.01, 0.1, -0.45],
  [0.01, 0.14, -0.48],
  [0.42, -0.27, 0.17],
  [0.84, 0.12, 1.25],
  [0, 0, 0],
]
function Sculptures({ active, paused }: { active: number; paused: boolean }) {
  const cursor = useRef([0, 0])
  const { size, gl, invalidate } = useThree()
  const contents = useMemo(
    () =>
      [-1, 0, 1, 2, 3, 4, 5].map((i) => {
        const mat = new T.ShaderMaterial({
          vertexShader,
          fragmentShader,
          transparent: true,
          blending: T.AdditiveBlending,
          premultipliedAlpha: true,
          depthWrite: false,
          depthTest: false,
          uniforms: { point: { value: 1 }, dpi: { value: 1 }, clock: { value: 0 } },
        })
        return new T.Points(i < 0 ? dust() : sculpture(i), mat)
      }),
    [],
  )
  useEffect(() => {
    const move = (e: PointerEvent) => {
      cursor.current = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5]
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])
  useEffect(() => {
    invalidate()
  }, [active, paused, invalidate])
  useEffect(
    () => () =>
      contents.forEach((o) => {
        o.geometry.dispose()
        o.material.dispose()
      }),
    [contents],
  )
  const time = useRef(0)
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.054)
    if (!paused) time.current += dt
    const { width: w, height: h } = size
    const t = time.current,
      m = w <= 800
    const [u, v] = paused ? [0, 0] : cursor.current
    contents.forEach((o, j) => {
      const i = j - 1,
        un = o.material.uniforms
      un.dpi.value = gl.getPixelRatio()
      un.clock.value = t
      if (i < 0) {
        o.position.set(u * 16 + sin(t * 0.06) * 16, v * 9 + sin(t * 0.08) * 20, 0)
        o.scale.set(w, h, 1)
        un.point.value = 0.98
        return
      }
      const [x, y] = (w <= 535 ? phone : m ? mobile : desktop)[i]
      const hot = active === i
      const radius = Math.min(w * (w <= 535 ? 0.134 : m ? 0.118 : 0.09), h * (w <= 535 ? 0.079 : 0.137))
      const base = radius * (i === 2 ? 1.04 : i === 4 ? 0.89 : i === 5 ? 1.14 : 1)
      const target = base * (hot ? 1.17 : 1)
      const s = paused || o.scale.x === 1 ? target : T.MathUtils.lerp(o.scale.x, target, 1 - exp(-6 * dt))
      o.scale.setScalar(s)
      o.position.set(
        (x - 0.5) * w + u * 12 + cos(t * 0.26 + i * 3) * 4,
        (0.5 - y) * h + sin(t * 0.44 + i) * 7 - v * 9,
        0,
      )
      const [a, b, c] = tilt[i]
      o.rotation.set(
        a + 0.16 * sin(t * 0.22 + i) + v * 0.19,
        b + sin(t * 0.28 + i) * 0.35 + u * 0.3,
        c + (i === 1 || i >= 3 ? t * 0.09 : 0.12 * sin(t * 0.19)),
      )
      un.point.value = Math.max(0.48, Math.min(1.5, radius / 93)) * (hot ? 1.12 : 1)
    })
  })
  return (
    <>
      {contents.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </>
  )
}
export default function Universe(props: { active: number; paused: boolean }) {
  const [enabled, enable] = useState(false)
  useEffect(() => {
    const c = document.createElement('canvas'),
      gl = c.getContext('webgl2')
    enable(!!gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }, [])
  return (
    <div className="mx-cosmos" aria-hidden="true">
      {enabled ? (
        <Canvas
          frameloop={props.paused ? 'demand' : 'always'}
          dpr={[1, 1.65]}
          orthographic
          camera={{ position: [0, 0, 750], near: 0.1, far: 1800 }}
          gl={{ antialias: false, alpha: true }}
        >
          <Sculptures {...props} />
          <Glow />
        </Canvas>
      ) : (
        <div className="mx-backdrop" />
      )}
    </div>
  )
}
