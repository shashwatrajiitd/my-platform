import * as T from 'three'
import { rng } from './cosmosModel'
import type { LabState } from './studies'

export const tau = Math.PI * 2
export type Bench = ReturnType<typeof workbench>
export type Experiment = (b: Bench) => (state: LabState, dt: number, fit: number) => string

export function workbench(root: T.Group, camera: T.PerspectiveCamera) {
  const uniforms = {
    time: { value: 0 },
    field: { value: 0 },
    variant: { value: 0 },
    heightPx: { value: 1 },
    phase: { value: 0 },
  }
  const steel = new T.MeshStandardMaterial({ color: 0x8b9bb2, metalness: 0.96, roughness: 0.31 })
  const dark = new T.MeshStandardMaterial({ color: 0x273344, metalness: 0.82, roughness: 0.39 })
  const copper = new T.MeshStandardMaterial({ color: 0xe88750, metalness: 0.87, roughness: 0.24 })
  function neon(color: number) {
    return new T.MeshBasicMaterial({ color, toneMapped: false })
  }
  function cylinder(parent: T.Object3D, r: number, y: number, h: number, material: T.Material) {
    const body = new T.Mesh(new T.CylinderGeometry(r, r, h, 96), material)
    body.position.y = y
    parent.add(body)
    return body
  }
  function hoop(parent: T.Object3D, r: number, y: number, w: number, material: T.Material) {
    const band = new T.Mesh(new T.TorusGeometry(r, w, 10, 100), material)
    band.rotation.x = -Math.PI / 2
    band.position.y = y
    parent.add(band)
    return band
  }
  function light(parent: T.Object3D, color: number, power: number, y: number) {
    const point = new T.PointLight(color, power)
    point.position.y = y
    parent.add(point)
    return point
  }
  // Render a family of continuous paths with one indexed draw.
  function wire(count: number, steps: number, color: number, opacity: number) {
    const geometry = new T.BufferGeometry()
    const attr = new T.BufferAttribute(new Float32Array(3 * count * (steps + 1)), 3)
    const indices = []
    for (let i = 0; i < count; i++)
      for (let j = 0; j < steps; j++) {
        const k = i * (steps + 1) + j
        indices.push(k, k + 1)
      }
    geometry.setIndex(indices)
    geometry.setAttribute('position', attr)
    const lines = new T.LineSegments(
      geometry,
      new T.LineBasicMaterial({
        color,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    )
    lines.frustumCulled = false
    root.add(lines)
    const p = new T.Vector3()
    function path(draw: (i: number, f: number, p: T.Vector3) => void) {
      for (let i = 0; i < count; i++)
        for (let j = 0; j <= steps; j++) {
          draw(i, j / steps, p)
          attr.setXYZ(i * (steps + 1) + j, p.x, p.y, p.z)
        }
      attr.needsUpdate = true
    }
    return { lines, path }
  }
  // positions hold independent uniform seeds. Each shader evaluates paths in
  // model space and converts a world-space diameter to framebuffer pixels.
  function mist(n: number, body: string, helpers = '') {
    const geometry = new T.BufferGeometry(),
      next = rng(528 + n)
    geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute(Float32Array.from({ length: n * 3 }, next), 3),
    )
    const material = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
       uniform float time,field,variant,heightPx,phase;
       varying vec3 tint;
       const float tau=6.28318530718;
       const float pi=3.14159265359;
       ${helpers}
       void main(){
         vec3 q=position;
         float r=fract(46.1*q.x+27.5*q.y+41.3*q.z);
         float j=fract(89.5*q.x+17.1*q.y+14.6*q.z);
         vec3 p=vec3(0.);
         float size=.022;
         tint=vec3(1.);
         ${body}
         vec4 mv=modelViewMatrix*vec4(p,1.);
         float diameter=.5*heightPx*projectionMatrix[1][1]*size/max(.05,-mv.z);
         gl_Position=projectionMatrix*mv;
         gl_PointSize=clamp(diameter,1.,160.);
         tint*=min(1.,diameter*diameter);
       }
     `,
      fragmentShader: `
       varying vec3 tint;
       void main(){
         vec2 d=gl_PointCoord-.5;
         float d2=dot(d,d);
         gl_FragColor=vec4(tint*(exp(-38.*d2)+.073*exp(-14.*d2)),1.);
       }
     `,
    })
    const points = new T.Points(geometry, material)
    points.frustumCulled = false
    root.add(points)
    return points
  }
  return {
    root,
    camera,
    uniforms,
    steel,
    copper,
    dark,
    cylinder,
    hoop,
    light,
    wire,
    mist,
    neon,
    view: { y: 0, x: 0.22, distance: 6, auto: 0.04 },
  }
}
