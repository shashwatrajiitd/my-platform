import * as T from 'three'
import { computeField, type FieldSolver } from '../math/chaosCompute'
import { add, clamp, glow, mesh, randomSequence, tau, type Experiment } from './fieldScene'
import { intensity, Packet, radial, tesseral } from './uncertaintyMath'

export const initialQuantum = {
  separation: 1.18,
  wavelength: 0.082,
  detector: false,
  firing: true,
  impulse: 0,
  reset: 0,
  phase: 0,
  width: 1.04,
  waveK: 2.4,
  height: 4.1,
  barrier: 1,
  k: 2.5,
  n: 4,
  l: 3,
  m: 2,
  mix: 0,
}
type Settings = typeof initialQuantum
type Quantum = Experiment<Settings>
const dotShader = `
 varying vec3 vColor;
 varying float strength;
 void main(){
   vec2 p=gl_PointCoord-.5;
   float d=dot(p,p);
   if(d>.25)discard;
   gl_FragColor=vec4(vColor,strength*exp(-15.*d));
 }`
function particles(root: T.Object3D, count: number, code: string) {
  const g = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const mix = new T.BufferAttribute(new Float32Array(count * 2), 2)
  g.setAttribute('position', pos)
  g.setAttribute('samplePair', mix)
  const uniforms = { clock: { value: 0 }, pixel: { value: 1 }, theta: { value: 0 }, phase: { value: 0 } }
  const m = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
   uniform float clock,pixel,theta,phase;
   attribute vec2 samplePair;
   varying vec3 vColor;
   varying float strength;
   void main(){
     vec4 v=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*v;
     ${code}
   }`,
    fragmentShader: dotShader,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const dots = add(root, new T.Points(g, m))
  dots.frustumCulled = false
  return { dots, uniforms, pos, mix }
}
function size(c: HTMLCanvasElement) {
  return Math.max(0.72, c.height / 650)
}
function rangeCamera(camera: T.PerspectiveCamera, aspect: number, distance: number, ratio = 1.65) {
  camera.position.set(0, 0, distance * Math.max(1, ratio / aspect))
}
const slit: Quantum = ({ root, camera, canvas }) => {
  const dark = new T.MeshStandardMaterial({ color: 0x344479, metalness: 0.28, roughness: 0.36 })
  const neon = new T.MeshBasicMaterial({ color: 0x6cb9ff })
  const rib = new T.BoxGeometry(1, 1, 1)
  const plates = [-1, 0, 1].map(() => mesh(root, rib, dark))
  const rims = [0, 1, 2, 3].map(() => mesh(root, rib, neon))
  const screen = mesh(
    root,
    new T.PlaneGeometry(5.78, 2.85),
    new T.MeshBasicMaterial({ color: 0x040a1e }),
    0,
    0.32,
    -1.76,
  )
  const border = new T.LineSegments(
    new T.EdgesGeometry(screen.geometry),
    new T.LineBasicMaterial({ color: 0x5c74b0 }),
  )
  screen.add(border)
  const lamp = glow(root, 0x4d90ff, 1.5)
  lamp.position.set(0, -0.17, 2.65)
  const source = mesh(
    root,
    new T.SphereGeometry(0.064, 24, 16),
    new T.MeshBasicMaterial({ color: 0xcbf6ff }),
    0,
    -0.17,
    2.65,
  )
  const beam = mesh(
    root,
    new T.ConeGeometry(0.56, 2.62, 64, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { clock: { value: 0 } },
      vertexShader:
        'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 st;uniform float clock;
  void main(){float q=pow(.5+.5*cos(st.y*96.+clock*10.),10.);
    gl_FragColor=vec4(.28,.41,1.,(.034+.14*q)*st.y);}`,
    }),
    0,
    -0.17,
    1.31,
  )
  beam.rotation.x = Math.PI / 2
  const detector = [-1, 1].map(() =>
    mesh(root, new T.BoxGeometry(0.29, 0.14, 0.16), new T.MeshBasicMaterial({ color: 0xfbb4ff })),
  )
  const max = 28000
  const { dots, uniforms, pos } = particles(
    root,
    max,
    `
   vColor=mix(vec3(.18,.38,1.),vec3(.51,.93,1.),fract(position.y*17.));
   gl_PointSize=clamp(pixel*3.2,2.3,5.);
   strength=.89;
 `,
  )
  dots.position.set(0, 0.32, -1.748)
  const fronts = Array.from({ length: 2 }, () =>
    mesh(
      root,
      new T.PlaneGeometry(5.72, 1.79),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        uniforms: { center: { value: 0 }, wavelength: { value: 0 }, clock: { value: 0 } },
        vertexShader:
          'varying vec2 p;void main(){p=vec2(position.x,.895-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 p;uniform float clock,wavelength,center;
   void main(){
    vec2 u=p-vec2(center,0.);
    float d=length(u);
    float blue=.035+.48*pow(.5+.5*cos(6.283*(d/wavelength-clock*1.6)),7.);
    gl_FragColor=vec4(.28,.58,1.,blue*exp(-.62*d)*smoothstep(.28,1.,p.y/max(d,.001)));
   }`,
      }),
      0,
      -0.16,
      -0.85,
    ),
  )
  fronts.forEach((m) => (m.rotation.x = -Math.PI / 2))
  let last = '',
    count = 0,
    start = 0,
    shot = 0,
    burst = 0,
    ready = false
  const spark = glow(root, 0x92d8ff, 0.24)
  let flash = 0
  return {
    advance({ v, aspect, time, dt, tour, paused }) {
      rangeCamera(camera, aspect, 7.95, 1.27)
      root.rotation.set(0.407 + 0.055 * Math.sin(time * 0.4), -0.27 + 0.12 * Math.cos(time * 0.26), -0.018)
      const watched = tour ? time > 8 : v.detector
      const key = [v.separation, v.wavelength, watched, v.reset].join()
      if (last !== key) {
        const first = !last
        last = key
        const dice = randomSequence(1864)
        const a = v.separation / 2,
          b = 0.115
        for (let i = 0; i < 3; i++) {
          const left = [-2.8, -a + b, a + b][i],
            right = [-a - b, a - b, 2.8][i]
          plates[i].position.set((right + left) / 2, -0.16, 0)
          plates[i].scale.set(right - left, 0.59, 0.055)
        }
        rims.forEach((edge, i) => {
          edge.position.set((i < 2 ? -a : a) + (i % 2 ? b : -b), -0.16, 0.037)
          edge.scale.set(0.015, 0.59, 0.016)
        })
        detector.forEach((d, i) => {
          d.visible = watched
          d.position.set(i ? a : -a, 0.23, 0.02)
          const m = fronts[i].material as T.ShaderMaterial
          m.uniforms.center.value = i ? a : -a
          m.uniforms.wavelength.value = v.wavelength * 1.7
        })
        for (let i = 0; i < max; i++) {
          let u
          do {
            u = (dice() - 0.5) * 0.86
          } while (dice() * (watched ? 1 : 2) > intensity(u, v.separation, v.wavelength, watched))
          const vertical = (dice() + dice() + dice() - 1.5) * 0.86
          pos.setXYZ(i, (u / 0.43) * 2.79, vertical, 0)
        }
        pos.needsUpdate = true
        count = (first && (!tour || paused)) || (paused && v.firing) ? 7100 : 0
        start = time
        burst = 0
        flash = 0
        if (first || v.impulse < shot) shot = v.impulse
      }
      uniforms.pixel.value = size(canvas)
      for (const m of fronts) (m.material as T.ShaderMaterial).uniforms.clock.value = time
      ;(beam.material as T.ShaderMaterial).uniforms.clock.value = time
      beam.scale.x = v.separation / 1.13
      source.scale.setScalar(1 + 0.23 * Math.sin(time * 6))
      if (shot !== v.impulse) {
        if (count >= max) count = 0
        burst += v.impulse - shot
        shot = v.impulse
      }
      const rate = tour ? (time - start < 1.6 ? 5 : clamp((time - start - 1.6) * 1400, 64, 5300)) : 1500
      const next = Math.min(max, count + burst + dt * (tour || v.firing ? rate : 0))
      burst = 0
      if (Math.floor(next) > Math.floor(count)) {
        const i = Math.floor(next) - 1
        spark.position.set(pos.getX(i), pos.getY(i) + 0.32, -1.72)
        flash = 1
        ready = true
      }
      count = next
      flash = Math.max(0, flash - dt * 3)
      spark.visible = ready && flash > 0
      spark.material.opacity = flash
      dots.geometry.setDrawRange(0, Math.floor(count))
      return (
        Math.floor(count).toLocaleString('en-US') +
        (Math.floor(count) === 1 ? ' detection · ' : ' detections · ') +
        (watched ? 'Path recorded' : 'No path record')
      )
    },
  }
}

const side = 160
// The free-particle propagator retains a Gaussian profile in two dimensions.
// The complex width introduces spreading and a position-dependent phase.
const kernel = `
 @group(0) @binding(0) var<storage,read> inputData: array<vec4f>;
 @group(0) @binding(1) var<storage,read_write> outputData: array<vec4f>;
 @group(0) @binding(2) var<uniform> setup: vec4f;
 fn packet(x:f32,y:f32,sign:f32,phase:f32) -> vec2f {
   let a=setup.x; let width=setup.y; let k=setup.z;
   let u=a/(width*width);
   let dx=x+sign*(3.-k*a);
   let v=(dx*dx+y*y)/(2.*width*width*(1.+u*u));
   let value=exp(-v)/sqrt(1.+u*u);
   let arg=sign*k*x-.5*k*k*a+v*u-atan(u)+phase;
   return value*vec2f(cos(arg),sin(arg));
 }
 @compute @workgroup_size(64)
 fn advance(@builtin(global_invocation_id) gid:vec3u) {
   let i=gid.x;let p=inputData[i];
   let z=packet(p.x,p.y,1.,0.)+packet(p.x,p.y,-1.,setup.w);
   outputData[i]=vec4f(z,p.xy);
 }`

const wave: Quantum = ({ root, camera }) => {
  const g = new T.PlaneGeometry(6.3, 4.2, side - 1, side - 1)
  const input = new Float32Array(side * side * 4),
    data = new Float32Array(input.length)
  const pos = g.attributes.position
  const amplitudes = new T.BufferAttribute(new Float32Array(side * side * 2), 2)
  g.setAttribute('psi', amplitudes)
  for (let i = 0; i < pos.count; i++) {
    input[4 * i] = pos.getX(i) * 2
    input[4 * i + 1] = pos.getY(i) * 2
  }
  const surface = mesh(
    root,
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      side: T.DoubleSide,
      vertexShader: `attribute vec2 psi;varying vec2 value;varying vec2 st;
  void main(){
   st=uv;value=psi;vec3 p=position;p.z=length(value)*1.35;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
      fragmentShader: `varying vec2 value;varying vec2 st;
  void main(){
    float m=length(value);
    float angle=atan(value.y,value.x);
    vec3 color=.51+.49*cos(angle+vec3(1.15,3.27,5.36));
    vec2 d=st*vec2(60.,40.);
    vec2 grid=abs(fract(d-.5)-.5)/fwidth(d);
    float thin=1.-min(1.,min(grid.x,grid.y));
    float edge=smoothstep(.0,.14,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
    vec3 sheen=mix(vec3(.1,.14,.45),color,smoothstep(.005,.25,m));
    gl_FragColor=vec4(sheen*(.43+thin*.59)+thin*vec3(.2,.36,.75)+m*.13,edge*(.17+thin*.66+smoothstep(.02,.3,m)));
  }`,
    }),
  )
  surface.rotation.x = -Math.PI * 0.5
  let gpu: FieldSolver | undefined,
    disposed = false,
    pending = false,
    complete = false
  function fail() {
    gpu = undefined
    pending = false
  }
  void computeField(kernel, input.byteLength, [(side * side) / 64, 1], fail)
    .then((v) => {
      if (disposed) v?.dispose()
      else gpu = v
    })
    .catch(fail)
  function upload(field: Float32Array) {
    for (let i = 0; i < pos.count; i++) amplitudes.setXY(i, field[i * 4], field[i * 4 + 1])
    amplitudes.needsUpdate = true
    complete = true
  }
  return {
    advance({ v, time, paused, aspect }) {
      rangeCamera(camera, aspect, 7.55, 1.32)
      root.rotation.set(0.61 + 0.16 * Math.cos(time * 0.46), 0.14 * Math.sin(time * 0.44), 0)
      const t = paused && time === 0 ? 3 / v.waveK : ((1 - Math.cos(time * 0.57)) * 3) / v.waveK
      const width = v.width,
        k = v.waveK,
        phase = v.phase
      if (gpu && !pending && !paused) {
        pending = true
        gpu.step(input, new Float32Array([t, width, k, phase]), 1, (next) => {
          if (!disposed) upload(next)
          pending = false
        })
      }
      if (!gpu || !complete || paused) {
        const u = t / (width * width),
          a = 1 / Math.sqrt(1 + u * u)
        for (let i = 0; i < input.length; i += 4) {
          const x = input[i],
            y = input[i + 1],
            offset = 3 - k * t
          let re = 0,
            im = 0
          for (let s = -1; s <= 1; s += 2) {
            const d = ((x + s * offset) ** 2 + y * y) / (2 * width * width * (1 + u * u))
            const arg = s * k * x - 0.5 * k * k * t + d * u - Math.atan(u) + (s === 1 ? 0 : phase)
            re += Math.cos(arg) * Math.exp(-d) * a
            im += Math.sin(arg) * Math.exp(-d) * a
          }
          data[i] = re
          data[i + 1] = im
        }
        upload(data)
      }
      return 'Height |Ψ| · Hue arg Ψ · ' + (gpu && !paused ? 'WebGPU' : 'Free evolution')
    },
    stop() {
      disposed = true
      gpu?.dispose()
    },
  }
}

const tunnel: Quantum = ({ root, camera }) => {
  const line = new T.PlaneGeometry(6.4, 1, 1022, 1)
  const level = new T.BufferAttribute(new Float32Array(2046), 1)
  line.setAttribute('wave', level)
  const main = mesh(
    root,
    line,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `attribute float wave;varying vec2 xy;void main(){xy=uv; vec3 p=position;p.y=wave*uv.y;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 xy;void main(){vec3 tint=mix(vec3(.41,.22,1.),vec3(.12,.9,1.),step(.5,xy.x));
   gl_FragColor=vec4(tint+pow(xy.y,25.)*.6,.23+.4*xy.y+.65*pow(xy.y,18.));}`,
    }),
  )
  main.position.y = -0.85
  const ground = add(root, new T.GridHelper(7, 32, 0x879df8, 0x412e87), 0, -0.86)
  ground.material.transparent = true
  ground.material.opacity = 0.35
  const slab = mesh(
    root,
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.18, color: 0x87b9ff, depthWrite: false }),
  )
  slab.add(
    new T.LineSegments(new T.EdgesGeometry(slab.geometry), new T.LineBasicMaterial({ color: 0x8fdfff })),
  )
  const tracks = Array.from({ length: 34 }, (_, i) => {
    const echo = mesh(root, line, main.material)
    echo.position.set(0, -0.86, (i - 17) * 0.057)
    echo.scale.y = 0.55 * Math.exp(-(((i - 17) / 7) ** 2))
    return echo
  })
  let key = '',
    packet: Packet | undefined,
    elapsed = 0
  return {
    advance({ v, dt, aspect, time, paused, tour }) {
      rangeCamera(camera, aspect, 7.05, 1.43)
      root.rotation.set(0.2 + 0.08 * Math.cos(time * 0.5), -0.19 + 0.14 * Math.sin(time * 0.54), 0)
      const signature = [v.height, v.barrier, v.k, v.reset].join()
      if (!packet || signature !== key) {
        key = signature
        packet = new Packet(v.height, v.barrier, v.k)
        elapsed = paused ? 15 / v.k : 0
      }
      elapsed += dt * (tour ? 0.58 : 1)
      if (elapsed > 22 / v.k) {
        packet = new Packet(v.height, v.barrier, v.k)
        elapsed = 0
      }
      packet.advance(Math.max(0, Math.floor((Math.min(elapsed, 19 / v.k) - packet.time) / packet.dt)))
      for (let i = 0; i < packet.size; i++) {
        const h = 3.55 * Math.hypot(packet.re[i], packet.im[i])
        level.setX(i, h)
        level.setX(i + packet.size, h)
      }
      level.needsUpdate = true
      tracks.forEach((t) => (t.visible = aspect > 0.52))
      const h = v.height * 0.4
      slab.scale.set(v.barrier * 0.1, h, 1.92)
      slab.position.y = h / 2 - 0.85
      return (
        'Mean E ≈ ' +
        (v.k ** 2 / 2 + 1 / 32).toFixed(2) +
        ' · Beyond barrier ' +
        (100 * packet.probability(v.barrier / 2)).toFixed(1) +
        '%'
      )
    },
  }
}

export function secondState(n: number, l: number, m: number) {
  // Choose a distinct eigenstate so the squared weights add to one.
  return l > 0 ? [n, l, m === 0 ? 1 : -m] : n === 1 ? [2, 1, 0] : [n, 1, 0]
}
export function orbitalLabel(n: number, l: number, m: number) {
  return n + 'spdf'[l] + ' (' + (m > 0 ? '+' : '') + m + ')'
}

const cloud: Quantum = ({ root, camera, canvas }) => {
  const n = 152000
  const { pos, mix, uniforms } = particles(
    root,
    n,
    `
   float a=samplePair.x*cos(theta),b=samplePair.y*sin(theta);
   vec2 density=vec2(a+b*cos(phase),b*sin(phase));
   float weight=dot(density,density);
   vColor=mix(vec3(.45,.17,1.),vec3(.018,.61,1.),smoothstep(-.12,.12,density.x));
   strength=min(.82,.126*weight);
   gl_PointSize=clamp(5.3*pixel*(8./-v.z),1.75,8.);
 `,
  )
  glow(root, 0x8ca3ff, 0.26)
  mesh(root, new T.SphereGeometry(0.022, 20, 12), new T.MeshBasicMaterial({ color: 0xffebbf }))
  let last = ''
  return {
    advance({ v, time, tour, aspect, paused }) {
      rangeCamera(camera, aspect, 7.8, 1.04)
      root.rotation.set(0.39 + 0.25 * Math.sin(time * 0.27), 0.46 + time * 0.21, 0.23)
      const [n2, l2, m2] = secondState(v.n, v.l, v.m)
      const key = [v.n, v.l, v.m].join()
      if (last !== key) {
        last = key
        const rand = randomSequence(3748),
          limit = 4 * Math.max(v.n, n2) ** 2,
          dr = limit / 4096
        const cdf = new Float64Array(4096)
        let sum = 0
        for (let i = 0; i < cdf.length; i++) {
          const r = dr * (i + 0.5)
          sum += r * r * (radial(v.n, v.l, r) ** 2 + radial(n2, l2, r) ** 2)
          cdf[i] = sum
        }
        // Draw radii from a mixture of both radial distributions. The correction
        // 8π / (R₁²+R₂²) in the squared shader weights removes radial sampling bias.
        for (let i = 0; i < n; i++) {
          const t = rand() * sum
          let a = 0,
            b = cdf.length - 1
          while (a < b) {
            const j = (a + b) >> 1
            if (cdf[j] < t) a = j + 1
            else b = j
          }
          const r = (a + rand()) * dr,
            z = rand() * 2 - 1,
            phi = rand() * tau,
            xy = Math.sqrt(1 - z * z)
          const A = radial(v.n, v.l, r),
            B = radial(n2, l2, r),
            norm = Math.sqrt((8 * Math.PI) / (A * A + B * B + 1e-30))
          mix.setXY(i, norm * A * tesseral(v.l, v.m, z, phi), norm * B * tesseral(l2, m2, z, phi))
          const d = (r * (v.n === 1 ? 6.4 : 5.0)) / limit
          pos.setXYZ(i, d * xy * Math.cos(phi), d * z, d * xy * Math.sin(phi))
        }
        mix.needsUpdate = pos.needsUpdate = true
      }
      uniforms.pixel.value = size(canvas) * Math.min(1, aspect)
      uniforms.theta.value = tour ? (1 - Math.cos((time * tau) / 16)) * Math.PI * 0.25 : v.mix * Math.PI * 0.5
      uniforms.phase.value = 0.5 * (1 / n2 ** 2 - 1 / v.n ** 2) * time * 4
      return (
        orbitalLabel(v.n, v.l, v.m) +
        ' ↔ ' +
        orbitalLabel(n2, l2, m2) +
        ' · ' +
        Math.round(100 * Math.sin(uniforms.theta.value) ** 2) +
        '% second state'
      )
    },
  }
}
export const quantum: Quantum = (space) => [slit, wave, tunnel, cloud][space.stage](space)
