import * as T from 'three'
import { computeField, type FieldSolver } from '../math/chaosCompute'
import { rng, bodies, bodyCount, gravityKernel, gravityStep, softening } from './cosmosModel'

type Position = [number, number, number]
const tau = Math.PI * 2
let random = rng(83128)
const signed = () => 2 * random() - 1
const bell = () => signed() + signed() + signed()
type Kind = 'galaxy' | 'web' | 'supercluster' | 'bodies'
const warm = [1, 0.58, 0.22],
  violet = [0.49, 0.26, 1],
  blue = [0.18, 0.48, 1]
function pigment(from: number[], to: number[], t: number) {
  return from.map((n, i) => n * (1 - t) + to[i] * t)
}

function cloud(count: number, kind: Kind) {
  const pos = new Float32Array(3 * count),
    color = pos.slice(),
    data = new Float32Array(4 * count)
  const geometry = new T.BufferGeometry(),
    position = new T.BufferAttribute(pos, 3)
  geometry.setAttribute('position', position)
  geometry.setAttribute('tint', new T.BufferAttribute(color, 3))
  geometry.setAttribute('spec', new T.BufferAttribute(data, 4))
  function dot(i: number, p: Position, c: number[], size: number, gain: number, dark = false) {
    pos.set(p, 3 * i)
    color.set(c, 3 * i)
    data.set([size, gain, dark ? 1 : 0, random()], 4 * i)
  }
  const uniforms = {
    time: { value: 0 },
    alpha: { value: 0 },
    dpr: { value: 1 },
    visibleMatter: { value: 1 },
    darkMatter: { value: 1 },
    collapse: { value: 1 },
    light: { value: 1 },
    horizon: { value: 0 },
    distanceScale: { value: 1 },
    early: { value: 0 },
  }
  const shader = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    defines: { [kind.toUpperCase()]: 1 },
    vertexShader: `
   attribute vec3 tint;
   attribute vec4 spec;
   uniform float time,alpha,dpr,visibleMatter,darkMatter,collapse,light,horizon,distanceScale,early;
   varying vec3 color;
   varying float type;
   float hash(float n){return fract(sin(n*716.715)*3166.702);}
   void main(){
    vec3 p=position;
    float seed=spec.w;
    float size=spec.x;
    vec3 c=tint*spec.y;
    float a=alpha*mix(visibleMatter,darkMatter,spec.z);
    #ifdef GALAXY
      float theta=time*.18/(.85+length(p.xy));
      p.xy=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*p.xy;
      p.z+=.02*sin(p.x*3.+time*.1);
    #endif
    #ifdef WEB
      vec3 scatter=vec3(hash(17.+seed),hash(83.+seed),hash(72.+seed))-.5;
      p+=scatter*(1.-collapse)*2.7;
      p=mix(p,p/max(.001,length(p))*pow(seed,.39)*1.08,horizon);
      p*=distanceScale;
      a*=mix(smoothstep(.0,.23,light-seed*.66),1.,spec.z);
      c+=early*vec3(.8,.4,.13)*.22;
      size*=1.+.44*horizon;
    #endif
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(size*dpr*3.5/max(.1,-mv.z),1.,115.);
    color=c*a*(.88+.12*sin(5.*time+seed*82.));
    type=seed;
   }
  `,
    fragmentShader: `
   varying vec3 color;
   varying float type;
   void main(){
     vec2 v=gl_PointCoord-.5;
     float d=dot(v,v);
     float glow=exp(-40.*d)+.11*exp(-12.*d);
     if(type>.986)glow+=.42*exp(-65.*min(abs(v.x),abs(v.y)))*exp(-9.*d);
     gl_FragColor=vec4(color*glow,1.);
   }
  `,
  })
  const points = new T.Points(geometry, shader)
  points.frustumCulled = false
  return { points, uniforms, dot, position }
}

export function spiral(count: number) {
  random = rng(83128 + count)
  const c = cloud(count, 'galaxy')
  for (let i = 0; i < count; i++) {
    const dark = i % 11 === 0,
      gas = i % 23 === 0,
      core = i % 5 === 0,
      spark = i % 113 === 0
    const r = dark ? random() ** 0.65 * 1.3 : core ? random() ** 1.6 * 0.43 : random() ** 0.76 * 1.21
    const a = (tau * (i % 4)) / 4 + 3.9 * r + bell() * (0.12 + 0.16 * r) + 0.6 * Math.sin(4 * r)
    const width = dark ? 0.28 : core ? 0.16 : 0.025 + r * 0.043
    const x = r * Math.cos(a) + width * bell(),
      y = r * Math.sin(a) + width * bell(),
      z = width * bell() * 0.51
    const tint = dark
      ? violet
      : core
        ? warm
        : pigment([1, 0.73, 0.46], i % 2 ? blue : violet, Math.min(1, r + 0.07))
    c.dot(
      i,
      [x, y, z],
      tint,
      dark ? 23 : gas ? 43 : spark ? 15 : 1.55 + random() * 2.51,
      dark ? 0.022 : gas ? 0.044 : spark ? 1.05 : 0.24 + random() * 0.66,
      dark,
    )
  }
  return c
}

export function filaments(count: number) {
  random = rng(29873876)
  const c = cloud(count, 'web')
  // A jittered spatial partition supplies local junctions. Only neighboring
  // cells can connect, avoiding long edges across unrelated structures.
  const corner = (x: number, y: number, z: number) => x + 7 * (y + 5 * z)
  const nodes: T.Vector3[] = []
  for (let z = 0; z < 4; z++)
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 7; x++)
        nodes.push(
          new T.Vector3(
            (x - 3 + signed() * 0.45) * 0.54,
            (y - 2 + signed() * 0.48) * 0.48,
            (z - 1.5 + signed() * 0.43) * 0.58,
          ),
        )
  const edges: T.Vector3[][] = []
  for (let z = 0; z < 4; z++)
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 7; x++) {
        const from = nodes[corner(x, y, z)]
        for (const [dx, dy, dz] of [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
          [1, 1, 0],
          [1, -1, 1],
        ]) {
          if (x + dx >= 7 || y + dy >= 5 || y + dy < 0 || z + dz >= 4 || random() < 0.37) continue
          const to = nodes[corner(x + dx, y + dy, z + dz)]
          const control = from
            .clone()
            .lerp(to, 0.5)
            .add(new T.Vector3(signed(), signed(), signed()).multiplyScalar(0.124))
          edges.push([from, control, to])
        }
      }
  for (let i = 0; i < count; i++) {
    const [a, b, d] = edges[i % edges.length]
    const t = random(),
      k = 1 - t,
      u = i % 4 === 0 ? 0 : t
    const dark = i % 3 === 0,
      gas = i % 19 === 0,
      bright = i % 149 === 0
    const spread = dark ? 0.017 : random() ** 3 * 0.027 + 0.0028
    const p: Position = [0, 0, 0]
    for (let j = 0; j < 3; j++)
      p[j] =
        (u === 0
          ? a.getComponent(j)
          : a.getComponent(j) * k * k + 2 * t * k * b.getComponent(j) + t * t * d.getComponent(j)) +
        bell() * spread
    const color = dark
      ? violet
      : bright || u === 0
        ? [1, 0.68, 0.28]
        : pigment(violet, [1, 0.75, 0.64], random() ** 2)
    c.dot(
      i,
      p,
      color,
      dark ? 18 : gas ? 27 : bright ? 18 : 1.85 + random() * 1.9,
      dark ? 0.044 : gas ? 0.106 : bright ? 1.35 : 0.23 + random() * 0.34,
      dark,
    )
  }
  return c
}

export function supercluster() {
  random = rng(987)
  const count = 60000,
    c = cloud(count, 'supercluster')
  for (let i = 0; i < count; i++) {
    const band = i % 129,
      phi = (tau * band) / 129,
      q = random(),
      t = q ** 0.57
    const z = Math.cos(phi * 4.3) * 0.34
    const x = 1.46 * t * Math.cos(phi) + 0.29 * Math.sin(t * 5 + phi * 3) * t
    const y = 0.96 * t * Math.sin(phi) + 0.36 * Math.sin(t * 6) * Math.cos(phi * 4.2)
    const glow = i % 53 === 0
    c.dot(
      i,
      [x + bell() * 0.005, y + bell() * 0.005, z * t + bell() * 0.008],
      band % 4 ? warm : violet,
      glow ? 21 : 3.2,
      glow ? 0.43 : 0.66,
      band % 4 === 0,
    )
  }
  return c
}

export function clusterSimulation() {
  const c = cloud(bodyCount, 'bodies')
  let field = bodies(),
    scratch = field.slice(),
    solver: FieldSolver | undefined,
    disposed = false,
    busy = false,
    epoch = 0,
    started = false
  const cfg = new Float32Array(4)
  for (let i = 0; i < bodyCount; i++)
    c.dot(i, [0, 0, 0], i < bodyCount / 2 ? [1, 0.59, 0.23] : [0.32, 0.67, 1], i % 27 ? 9 : 19, 0.95)
  function upload() {
    for (let i = 0; i < bodyCount; i++) c.position.setXYZ(i, field[i * 8], field[i * 8 + 1], field[i * 8 + 2])
    c.position.needsUpdate = true
  }
  function update(dt: number, g: number) {
    if (!started) {
      started = true
      void computeField(gravityKernel, field.byteLength, [bodyCount / 64, 1], () => {
        solver = undefined
        busy = false
      })
        .then((gpu) => {
          if (disposed) gpu?.dispose()
          else solver = gpu
        })
        .catch(() => {})
    }
    if (busy || dt <= 0) return
    const count = Math.ceil(dt / 0.006),
      h = dt / count
    if (solver) {
      const version = epoch
      busy = true
      cfg.set([g, h, softening, 0])
      solver.step(field, cfg, count, (result) => {
        busy = false
        if (version === epoch && !disposed) {
          field.set(result)
          upload()
        }
      })
    } else {
      for (let j = 0; j < count; j++) {
        gravityStep(field, scratch, h, g)
        const temp = field
        field = scratch
        scratch = temp
      }
      upload()
    }
  }
  upload()
  return {
    ...c,
    update,
    reset() {
      epoch++
      field = bodies()
      upload()
    },
    backend: () => (solver ? 'WebGPU' : 'CPU'),
    dispose() {
      disposed = true
      solver?.dispose()
    },
  }
}
