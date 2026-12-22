import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { buildFibers } from './dimensionsFibers'
import {
  clamp,
  cubeEdges,
  ease,
  hypercube,
  klein,
  sectionRadius,
  tau,
  type GeometryState,
} from './dimensionsGeometry'

function guides() {
  const root = new T.Group()
  const points = Array.from({ length: 2700 }, (_, i) => {
    const y = (2 * i) / 2700 - 1,
      r = Math.sqrt(1 - y * y),
      phi = tau * 0.618034 * i
    return new T.Vector3(Math.cos(phi) * r, y, Math.sin(phi) * r).multiplyScalar(21 + 5 * Math.sin(i))
  })
  const field = new T.Points(
    new T.BufferGeometry().setFromPoints(points),
    new T.PointsMaterial({
      size: 0.039,
      color: 0xc0ceff,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    }),
  )
  root.add(field)
  return root
}

function lightMap() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.08, '#ffffff99')
  g.addColorStop(0.29, '#ffffff2d')
  g.addColorStop(1, '#ffffff00')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}

function tesseract(map: T.Texture) {
  const root = new T.Group()
  const colors = [0x8cd7ff, 0xe190ff, 0xff9cba, 0xfde5a8]
  const ball = new T.SphereGeometry(1, 22, 16)
  const segment = new T.CylinderGeometry(1, 1, 1, 8)
  const vertices = Array.from({ length: 16 }, (_, i) => {
    const color = i >= 8 ? 0xffb284 : 0x9bcfff
    const core = new T.Mesh(
      ball,
      new T.MeshPhysicalMaterial({
        color,
        metalness: 0.24,
        roughness: 0.17,
        emissive: color,
        emissiveIntensity: 0.45,
        clearcoat: 1,
      }),
    )
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    root.add(core, halo)
    return { core, halo }
  })
  const rods = cubeEdges.map(([, , axis]) => {
    const color = colors[axis]
    const edge = new T.Mesh(segment, new T.MeshBasicMaterial({ color, transparent: true }))
    const bloom = new T.Mesh(
      segment,
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    root.add(edge, bloom)
    return { edge, bloom }
  })
  const up = new T.Vector3(0, 1, 0)
  function update(v: GeometryState, time: number) {
    const data = hypercube(v)
    const points = data.map(([x, y, z]) => new T.Vector3(x, y, z))
    const point = v.stage === 'Build' ? 1 - ease(v.dimension) : 0
    const radius = 0.045 + point * (0.096 + 0.011 * Math.sin(time * 4))
    for (let i = 0; i < 16; i++) {
      const { core, halo } = vertices[i]
      core.visible = halo.visible = i < points.length
      if (!core.visible) continue
      core.position.copy(points[i])
      halo.position.copy(points[i])
      const r = radius * (1 + 0.13 * data[i][3])
      core.scale.setScalar(r)
      halo.scale.setScalar(r * (10 + point * 10))
      halo.material.opacity = v.opacity
    }
    rods.forEach(({ edge, bloom }, i) => {
      const [a, b] = cubeEdges[i]
      edge.visible = bloom.visible = b < points.length
      if (!edge.visible) return
      const p = points[a],
        q = points[b],
        d = q.clone().sub(p)
      const length = d.length()
      edge.position.copy(p).lerp(q, 0.5)
      edge.quaternion.setFromUnitVectors(up, d.normalize())
      edge.scale.set(0.008, length, 0.008)
      edge.material.opacity = 0.11 + v.opacity * 0.89
      bloom.position.copy(edge.position)
      bloom.quaternion.copy(edge.quaternion)
      bloom.scale.set(0.025, length, 0.025)
      bloom.material.opacity = 0.14 * v.opacity
    })
  }
  return { root, update }
}

function bottleGeometry() {
  const geometry = new T.BufferGeometry()
  const steps = 228,
    rings = 112,
    points: number[] = [],
    uv: number[] = [],
    triangles: number[] = []
  for (let i = 0; i <= steps; i++)
    for (let j = 0; j <= rings; j++) {
      points.push(...klein((tau * i) / steps, (tau * j) / rings))
      uv.push(i / steps, j / rings)
      const k = i * (rings + 1) + j
      if (i < steps && j < rings) triangles.push(k, k + 1, k + rings + 1, k + rings + 1, k + 1, k + rings + 2)
    }
  geometry.setIndex(triangles)
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}

function surface(geometry: T.BufferGeometry, sphere: boolean) {
  const root = new T.Group()
  const glass = new T.MeshPhysicalMaterial({
    color: sphere ? 0x60a9ff : 0xb0aeff,
    metalness: 0.23,
    roughness: 0.14,
    ior: 1.48,
    iridescence: 1,
    iridescenceIOR: 1.6,
    iridescenceThicknessRange: [175, 850],
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const shell = new T.Mesh(geometry, glass)
  root.add(shell)
  const highlights = new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      intensity: { value: 1 },
      bands: { value: sphere ? new T.Vector2(22, 12) : new T.Vector2(56, 24) },
    },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
    varying vec3 n,ray;
    varying vec2 st;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      n=normalize(normalMatrix*normal);
      ray=normalize(-p.xyz);
      st=uv;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `
    varying vec3 n,ray;
    varying vec2 st;
    uniform float clock,intensity;
    uniform vec2 bands;
    void main(){
      vec3 N=normalize(n);
      float f=pow(1.-abs(dot(N,normalize(ray))),3.);
      vec2 dist=abs(fract(st*bands+.5)-.5)/max(fwidth(st*bands),vec2(.001));
      float lattice=1.-smoothstep(.0,.89,min(dist.x,dist.y));
      float wave=pow(.5+.5*cos(st.x*25.13274-clock*1.5),12.);
      vec3 tint=.5+.5*cos(vec3(1.2,3.4,5.7)+N.y*3.+f*3.+clock*.45);
      float strength=(.68*f+.15*wave+lattice*(.25+.23*wave))*intensity;
      gl_FragColor=vec4(.1+tint,strength);
    }`,
  })
  highlights.forceSinglePass = true
  const shimmer = new T.Mesh(geometry, highlights)
  shimmer.renderOrder = 3
  root.add(shimmer)
  function update(v: GeometryState, time: number) {
    glass.opacity = 0.12 + 0.56 * v.opacity
    highlights.uniforms.clock.value = time
    highlights.uniforms.intensity.value = 0.28 + 0.72 * v.opacity
  }
  return { root, update }
}

export function dimensionsScene(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!gl) return
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(34, 1, 0.04, 72)
  const pmrem = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment()
  const env = pmrem.fromScene(room, 0.035)
  room.dispose()
  pmrem.dispose()
  scene.environment = env.texture
  scene.environmentIntensity = 0.75
  const key = new T.DirectionalLight(0xffbbff, 2.4)
  key.position.set(3, 5, 4)
  const kick = new T.DirectionalLight(0x76cdff, 3.8)
  kick.position.set(-3, -2, -4)
  scene.add(key, kick)
  const dust = guides(),
    world = new T.Group(),
    map = lightMap()
  const cube = tesseract(map),
    fibers = buildFibers()
  const kleinGlass = surface(bottleGeometry(), false)
  const globe = surface(new T.SphereGeometry(1, 96, 64), true)
  const slice = new T.Group()
  slice.add(globe.root)
  const circle = new T.TorusGeometry(1.42, 0.005, 5, 144)
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(
      circle,
      new T.MeshBasicMaterial({ color: 0x9bbfff, transparent: true, opacity: 0.3 }),
    )
    if (i === 1) ring.rotation.y = Math.PI / 2
    if (i === 2) ring.rotation.x = Math.PI / 2
    slice.add(ring)
  }
  const dot = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color: 0xffa0ed,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  )
  slice.add(dot)
  world.add(cube.root, fibers.root, kleinGlass.root, slice)
  scene.add(world, dust)
  const spin = new T.Vector3()
  let width = 0,
    height = 0
  function draw(v: GeometryState, time: number) {
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
      width = canvas.clientWidth
      height = canvas.clientHeight
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.85, Math.sqrt(1750000 / (width * height))))
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      fibers.values.resolution.value.set(canvas.width, canvas.height)
    }
    camera.fov = 25 + v.perspective * 19
    camera.position.z = 2.14 / (Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect))
    camera.updateProjectionMatrix()
    dust.rotation.set(time * 0.008, time * 0.018, 0)
    cube.root.visible = v.stage === 'Build' || v.stage === 'Tesseract'
    fibers.root.visible = v.stage === 'Hopf'
    kleinGlass.root.visible = v.stage === 'Klein'
    slice.visible = v.stage === 'Slice'
    let scale = 1
    const t = time
    if (cube.root.visible) {
      cube.update(v, time)
      const lift = v.stage === 'Build' ? ease(v.dimension - 2) : 1
      spin.set(-0.43 * lift, 0.51 * lift, 0)
      scale = 1.18
    } else if (fibers.root.visible) {
      fibers.strip.instanceCount = v.fibers
      fibers.values.intensity.value = v.opacity
      fibers.values.clock.value = t
      fibers.values.latitude.value = v.twist
      spin.set(0.52 + 0.18 * Math.cos(t * 0.23), 0.15 + 0.25 * Math.sin(t * 0.14), t * 0.13)
      scale = 0.58
    } else if (kleinGlass.root.visible) {
      kleinGlass.update(v, t)
      spin.set(0.79 + 0.4 * Math.sin(t * 0.33), 0.2 * Math.cos(t * 0.29), -1.2 + t * 0.23)
    } else {
      const r = sectionRadius(v.slices)
      globe.update(v, t)
      globe.root.scale.setScalar(Math.max(0.0001, r * 1.42))
      dot.scale.setScalar(1.12 - 0.7 * r)
      spin.set(0.51, 0.58 + t * 0.17, 0.2)
    }
    world.rotation.set(spin.x + v.pitch, spin.y + v.yaw, spin.z, 'YXZ')
    world.scale.setScalar(scale * clamp(v.zoom, 0.52, 2.5))
    renderer.render(scene, camera)
  }
  function dispose() {
    const geometries = new Set<T.BufferGeometry>(),
      materials = new Set<T.Material>()
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
        if (!(o instanceof T.Sprite)) geometries.add(o.geometry)
        materials.add(o.material)
      }
    })
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    map.dispose()
    env.dispose()
    renderer.dispose()
  }
  return { draw, dispose }
}
