import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { flightSky } from './relativitySky'
import { lorentz, type View } from './relativityTheory'

// Meshes are baked into rest coordinates so every vertex undergoes the same
// inertial transformation, including the cabin and the four engine bells.
function craft() {
  const layers: T.BufferGeometry[][] = [[], [], []]
  const porcelain = 0xd2d6cd,
    steel = 0x738493,
    graphite = 0x252c39,
    orange = 0xfc5e1b,
    blue = 0x44dfff
  const root = new T.Group()
  function part(shape: T.BufferGeometry, tint: number, x: number, y = 0, z = 0, layer = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    if (g !== shape) shape.dispose()
    const c = new T.Color(tint)
    const count = g.attributes.position.count
    const values = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) c.toArray(values, i * 3)
    g.deleteAttribute('uv')
    g.setAttribute('color', new T.BufferAttribute(values, 3))
    g.translate(x, y, z)
    layers[layer].push(g)
  }
  function barrel(
    x: number,
    left: number,
    right: number,
    length: number,
    tint: number,
    y = 0,
    z = 0,
    layer = 0,
  ) {
    part(
      new T.CylinderGeometry(right, left, length, 40, Math.max(1, Math.ceil(length * 6))).rotateZ(
        -Math.PI / 2,
      ),
      tint,
      x,
      y,
      z,
      layer,
    )
  }
  function rail(
    x: number,
    y: number,
    z: number,
    l: number,
    h: number,
    w: number,
    tint: number,
    angle = 0,
    layer = 0,
  ) {
    part(new T.BoxGeometry(l, h, w, Math.max(1, Math.ceil(l * 7)), 2, 2).rotateZ(angle), tint, x, y, z, layer)
  }
  barrel(-0.94, 0.36, 0.4, 1.09, graphite)
  barrel(-0.5, 0.46, 0.53, 0.33, steel)
  barrel(0.13, 0.52, 0.49, 0.98, porcelain)
  barrel(0.79, 0.49, 0.355, 0.37, porcelain)
  barrel(1.32, 0.35, 0.11, 0.73, graphite, 0, 0, 1)
  barrel(1.83, 0.125, 0.018, 0.32, porcelain)
  for (let i = 0; i < 8; i++) barrel(-1.41 + i * 0.098, 0.402, 0.406, 0.047, steel)
  for (const x of [-0.31, 0.46]) barrel(x, 0.536, 0.536, 0.027, graphite)
  barrel(0.31, 0.517, 0.517, 0.092, orange)
  barrel(0.99, 0.367, 0.364, 0.06, steel)
  for (let k = 0; k < 4; k++) {
    const phi = k * Math.PI * 0.5 + 0.62
    const y = 0.59 * Math.sin(phi),
      z = 0.59 * Math.cos(phi)
    barrel(-1.66, 0.23, 0.157, 0.48, graphite, y, z)
    barrel(-1.895, 0.22, 0.22, 0.034, steel, y, z)
    barrel(-1.918, 0.188, 0.188, 0.024, blue, y, z, 2)
    barrel(-1.42, 0.15, 0.15, 0.082, orange, y, z, 2)
    barrel(-1.09, 0.205, 0.182, 0.63, porcelain, y, z)
    barrel(-0.67, 0.185, 0.058, 0.24, steel, y, z)
    for (let j = 0; j < 3; j++) barrel(-1.29 + j * 0.07, 0.21, 0.21, 0.025, graphite, y, z)
    rail(-0.93, y * 0.62, z * 0.62, 1.12, 0.28, 0.26, steel)
    rail(-1.31, y * 1.22, z, 1.08, 0.065, 0.083, graphite)
    rail(-1.75, y * 1.24, z, 0.18, 0.056, 0.092, blue, 0, 2)
  }
  for (const sign of [-1, 1]) {
    rail(-0.68, sign * 0.616, -0.12, 1.97, 0.17, 0.51, porcelain, -sign * 0.35)
    rail(-0.93, sign * 0.854, -0.13, 1.38, 0.117, 0.53, graphite, -sign * 0.37)
    rail(-1.39, sign * 1.039, -0.13, 0.35, 0.122, 0.55, orange, -sign * 0.37)
    rail(-1.4, sign * 1.12, -0.13, 0.48, 0.048, 0.24, steel, -sign * 0.12)
    rail(-1.6, sign * 1.145, -0.13, 0.092, 0.041, 0.25, 0xff6b32, 0, 2)
    rail(0.7, sign * 0.33, 0.19, 1.48, 0.055, 0.084, porcelain, -sign * 0.16)
    rail(0.27, sign * 0.164, 0.46, 0.88, 0.056, 0.049, graphite)
    for (let j = 0; j < 7; j++) rail(-0.064 + j * 0.101, sign * 0.164, 0.49, 0.048, 0.026, 0.018, blue, 0, 2)
  }
  rail(0.045, 0, 0.517, 0.82, 0.084, 0.046, graphite)
  const uniforms = { beta: { value: 0 }, shrink: { value: 1 }, optical: { value: 0 }, eye: { value: 8 } }
  layers.forEach((parts, i) => {
    const g = mergeGeometries(parts)
    const m =
      i === 2
        ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
        : new T.MeshStandardMaterial({
            vertexColors: true,
            roughness: i ? 0.075 : 0.32,
            metalness: i ? 0.88 : 0.5,
            side: T.DoubleSide,
          })
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader =
        `uniform float beta,shrink,optical,eye;\n` +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        vec4 world=modelMatrix*vec4(transformed,1.);
        world.x*=shrink;
        if(optical>.5) {
          float b=eye+beta*world.x;
          float c=eye*eye-dot(world.xy,world.xy)-(eye-world.z)*(eye-world.z);
          float emitted=c/(b+sqrt(max(0.,b*b-(1.-beta*beta)*c)));
          world.x+=beta*emitted;
        }
        vec4 mvPosition=viewMatrix*world;
        gl_Position=projectionMatrix*mvPosition;
     `,
        )
    }
    const mesh = new T.Mesh(g, m)
    mesh.frustumCulled = false
    root.add(mesh)
    parts.forEach((p) => p.dispose())
  })
  return { root, uniforms }
}

export function craftScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: false })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.21
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.04, 96)
  const sun = new T.DirectionalLight(0xffc693, 4.7),
    fill = new T.DirectionalLight(0x8acbff, 2.83)
  sun.position.set(-4, 6, 1)
  fill.position.set(4, -1, 2)
  const generator = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment()
  const env = generator.fromScene(room, 0.035)
  room.dispose()
  generator.dispose()
  scene.environment = env.texture
  scene.environmentIntensity = 0.53
  const sky = flightSky(),
    ship = craft()
  scene.add(sun, fill, sky.bg, sky.stars, ship.root)
  let width = 0,
    height = 0
  function draw(v: View, t: number, bank: number) {
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
      width = canvas.clientWidth
      height = canvas.clientHeight
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(1950000 / (width * height))))
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.position.z = 8.25 / Math.min(camera.aspect, 1)
      camera.updateProjectionMatrix()
    }
    const within = v.scene === 'Flight' && v.aboard
    ship.root.visible = v.scene === 'Length' || (v.scene === 'Flight' && !v.aboard)
    sky.uniforms.beta.value = within ? v.beta : 0
    sky.uniforms.aspect.value = width / height
    sky.uniforms.time.value = t
    sky.uniforms.zoom.value = 1.01
    sky.uniforms.beaming.value = v.beam ? 1 : 0
    sky.uniforms.colorShift.value = v.doppler ? 1 : 0
    const beta = v.aboard ? 0 : v.beta
    ship.uniforms.beta.value = beta
    ship.uniforms.eye.value = camera.position.z
    ship.uniforms.shrink.value = 1 / lorentz(beta)
    ship.uniforms.optical.value = v.optical || v.scene === 'Flight' ? 1 : 0
    ship.root.rotation.set(-0.23 + bank + 0.096 * Math.sin(t * 0.34), 0, 0)
    renderer.render(scene, camera)
  }
  function dispose() {
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points) {
        o.geometry.dispose()
        o.material.dispose()
      }
    })
    env.dispose()
    renderer.dispose()
  }
  return { draw, dispose }
}
