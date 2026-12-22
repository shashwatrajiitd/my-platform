import * as T from 'three'
import { chapterScene } from './chaosStage'
import type { SketchState } from './flowSketches'

// Monotone radial rearrangement. The source and target CDFs are r² and
// (r²-a²)/(1-a²). The increasing map is the gradient of a convex radial
// potential, making it optimal for squared Euclidean transport cost.
export function radiusAt(r: number, a: number) {
  return Math.sqrt(a * a + (1 - a * a) * r * r)
}

const vertex = `
uniform float progress,inner,count,gain,size;
varying vec3 color;
void main(){
  float i=float(gl_VertexID);
  float t=(i+.5)/count;
  // Two integer hash rounds avoid the loss of angular precision of a
  // large floating-point product at two million vertices.
  uint h=uint(gl_VertexID)*1664525u+1013904223u;
  h=(h^(h>>16u))*2246822519u;
  h=(h^(h>>13u))*3266489917u;
  float a=float(h^(h>>16u))/4294967296.*6.2831853;
  float r0=sqrt(t);
  float r1=sqrt(inner*inner+(1.-inner*inner)*t);
  float r=mix(r0,r1,progress);
  vec2 p=vec2(cos(a),sin(a))*r;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);
  gl_PointSize=size;
  float wave=sin(34.*r0-8.*a+3.*sin(3.*a));
  float hair=pow(.5+.5*cos(72.*a+13.*sin(2.*a)+18.*r0),8.);
  float lobe=.5+.5*sin(a*3.-9.*r0);
  vec3 tone=mix(vec3(.14,.32,1.),vec3(1.,.25,.19),lobe);
  tone=mix(tone,vec3(1.,.86,.46),hair*.47+.48*pow(max(0.,wave),5.));
  color=gain*tone*(.13+.24*(1.+wave)+hair*.93+.25*pow(r0,18.));
}
`
export function transport(canvas: HTMLCanvasElement, label: HTMLSpanElement, state: () => SketchState) {
  const stage = chapterScene(canvas)
  if (!stage) {
    label.textContent = 'This sketch requires WebGL 2.'
    return
  }
  const { camera, scene, renderer } = stage
  let count = canvas.clientWidth < 650 ? 400000 : 2000000
  const uniforms = {
    progress: { value: 0 },
    inner: { value: 0.69 },
    count: { value: count },
    size: { value: 1 },
    gain: { value: 1 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: 'varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}',
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const points = new T.Points(new T.BufferGeometry(), material)
  points.frustumCulled = false
  scene.add(points)
  let elapsed = 0,
    slow = 0
  stage.animate((dt, aspect) => {
    const { paused, level, rate, automatic, reflect } = state()
    if (!paused) {
      elapsed += dt
      slow = dt > 0.043 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 8 && count > 150000) {
        count = Math.max(150000, count / 2)
        slow = 0
      }
    }
    const fraction = automatic ? 0.5 + 0.5 * Math.sin(elapsed * 0.61) : level
    if (automatic) reflect(fraction)
    const span = Math.min(renderer.domElement.width, renderer.domElement.height)
    const size = Math.max(1, Math.ceil((span / Math.sqrt(count)) * 1.32))
    uniforms.size.value = size
    uniforms.gain.value = Math.min(
      0.92,
      ((0.49 * span * span) / (count * size * size)) * (1 - fraction * 0.43 * rate),
    )
    uniforms.inner.value = rate
    uniforms.progress.value = fraction
    uniforms.count.value = count
    points.geometry.setDrawRange(0, count)
    camera.position.z = 3.81 / Math.min(1, aspect)
    const text =
      count.toLocaleString('en-US') + ' particles · ' + Math.round(100 * fraction) + '% transported'
    if (label.textContent !== text) label.textContent = text
  })
  return () => stage.dispose()
}
