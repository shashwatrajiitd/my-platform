import * as THREE from 'three'
import { clamp, fieldH, fieldW } from './zetaMath'

export type Projection = {
  center: number
  sigma: number
  span: number
  depth: number
  angle: number
  tilt: number
  coloring: number
  line: number
}
export const relief = (m: number) => Math.log1p(Math.log1p(m)) * 0.83 - 0.48

// Same perspective as the vertex shader. The HUD and zero pins are drawn
// separately so thin type stays sharp on high-DPI displays.
export function project(p: Projection, w: number, h: number, t: number, s: number, height: number) {
  const a = ((t - p.center) * 2) / p.span,
    b = ((p.sigma - s) * 2) / p.depth
  const x = Math.cos(p.angle) * a + (Math.sin(p.angle) * b * h) / w
  const y = Math.cos(p.angle) * b - (Math.sin(p.angle) * a * w) / h
  const z = height * Math.sin(p.tilt)
  const d = y * Math.sin(p.tilt) - z * Math.cos(p.tilt)
  const f = Math.max(0.25, 1 + 0.23 * d)
  return { x: w * (0.5 + (0.5 * x) / f), y: h * (0.5 - (0.5 * (y * Math.cos(p.tilt) + z)) / f), f }
}

const vertex = `
attribute vec3 sampleValue;
uniform vec4 bounds;
uniform vec3 turn;
varying vec2 coords;
varying vec3 value;
varying vec3 surface;
varying float distant;
void main(){
  coords = position.xy;
  value = sampleValue;
  vec2 v = (coords-bounds.xy)*vec2(2.,-2.)/bounds.zw;
  float ca=cos(turn.x),sa=sin(turn.x);
  float ct=cos(turn.y),st=sin(turn.y);
  float x=ca*v.x+sa*v.y/turn.z;
  float y=ca*v.y-sa*v.x*turn.z;
  float z=position.z*st;
  surface=vec3(x*turn.z,y,z);
  distant=y*st-z*ct;
  gl_Position=vec4(x,y*ct+z,.18*distant,max(.25,1.+.23*distant));
}
`
const fragment = `
varying vec2 coords;
varying vec3 value;
varying vec3 surface;
varying float distant;
uniform vec3 turn;
uniform float palette;
uniform float line;
float band(float x,float thickness){
  float u=abs(fract(x+.5)-.5)/max(fwidth(x),.00001);
  return 1.-smoothstep(.0,thickness,u);
}
void main(){
  float a=atan(value.y,value.x);
  float m=value.z;
  float t=sin(turn.y);
  // Angle is periodic. Mix the unit vectors at vertices instead of
  // interpolating angles across the negative-real branch cut.
  vec3 spectral=.53+.47*cos(a+vec3(4.51,2.41,.31));
  spectral=pow(spectral,vec3(1.38));
  vec3 heat=mix(vec3(.018,.032,.11),vec3(.93,.31,.045),smoothstep(-2.7,1.6,m));
  heat=mix(heat,vec3(1.,.93,.68),smoothstep(.95,4.3,m));
  float contour=band(m*1.4427,1.15);
  vec3 hue=palette<.5?spectral:palette<1.5?heat:spectral;
  float rings=.83+.17*fract(m*1.4427);
  float brightness=.50+.32*tanh(m*.87);
  vec3 color=hue*(palette>1.5?.91:rings*brightness);
  float lines=max(band(coords.x,1.04),band(coords.y,1.04));
  float lattice=max(band(coords.x*4.,.85),band(coords.y*4.,.85));
  if(palette<1.5)color+=.18*contour*mix(hue,vec3(1.),.48);
  vec3 normal=normalize(cross(dFdx(surface),dFdy(surface)));
  vec3 eye=normalize(vec3(-surface.x*.12,-t-surface.y*.12,cos(turn.y)-surface.z*.12));
  vec3 key=normalize(vec3(-.45,-.34,.83));
  float diffuse=.25+.96*max(0.,dot(normal,key));
  float fresnel=pow(1.-abs(dot(eye,normal)),3.);
  float shine=pow(max(0.,dot(reflect(-key,normal),eye)),24.);
  vec3 metal=color*diffuse+fresnel*.37*vec3(.88,.94,1.)+shine*.61;
  color=mix(color,metal,t);
  color+=vec3(.92,.98,1.)*(lattice*(.018+t*.17)+lines*(.14+.2*t));
  if(palette<1.5)color*=smoothstep(-6.,-1.3,m)*.94+.06;
  float sigma=abs(coords.y-.5);
  float edge=max(fwidth(coords.y),.0001);
  float path=1.-smoothstep(.0,edge*1.6,sigma);
  color=mix(color,vec3(1.,.91,.54),path*line);
  color+=vec3(1.,.52,.08)*.62*exp(-sigma*19.)*line;
  color*=1.-(.52*clamp(distant,0.,1.))*t;
  float mask=min(min(50.-coords.x,coords.x+4.)*.25,min(4.5-coords.y,coords.y+3.5));
  mask=min(mask,coords.y+3.5-2.7*smoothstep(.05,.78,t));
  mask=mix(1.,mask,smoothstep(.0,.12,t));
  gl_FragColor=vec4(color, smoothstep(.0,.48,mask));
}
`

export function createTerrain(c: HTMLCanvasElement, field: Float32Array) {
  const gl = c.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) return cpuTerrain(c, field)
  const renderer = new THREE.WebGLRenderer({ canvas: c, context: gl, antialias: true, alpha: true })
  const scene = new THREE.Scene(),
    camera = new THREE.Camera()
  const geometry = new THREE.PlaneGeometry(1, 1, fieldW - 1, fieldH - 1)
  const positions = geometry.getAttribute('position')
  const samples = new Float32Array(fieldW * fieldH * 3)
  for (let i = 0; i < fieldW * fieldH; i++) {
    const re = field[i * 2],
      im = field[i * 2 + 1]
    const m = Math.hypot(re, im)
    const norm = Math.min(6, 1 / Math.max(0.01, m))
    samples[3 * i] = re * norm
    samples[3 * i + 1] = im * norm
    samples[3 * i + 2] = Math.log(Math.max(1e-6, m))
    positions.setXYZ(i, (i % fieldW) / 20 - 4, Math.floor(i / fieldW) / 20 - 3.5, relief(m))
  }
  geometry.setAttribute('sampleValue', new THREE.BufferAttribute(samples, 3))
  const uniforms = {
    bounds: { value: new THREE.Vector4() },
    turn: { value: new THREE.Vector3() },
    palette: { value: 0 },
    line: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    side: THREE.DoubleSide,
    transparent: true,
    forceSinglePass: true,
  })
  const terrain = new THREE.Mesh(geometry, material)
  terrain.frustumCulled = false
  scene.add(terrain)
  let width = 0,
    height = 0
  return {
    draw(p: Projection, w: number, h: number) {
      if (width !== w || height !== h) {
        width = w
        height = h
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7, Math.sqrt(1800000 / (w * h))))
        renderer.setSize(w, h, false)
      }
      uniforms.bounds.value.set(p.center, p.sigma, p.span, p.depth)
      uniforms.turn.value.set(p.angle, p.tilt, w / h)
      uniforms.palette.value = p.coloring
      uniforms.line.value = p.line
      renderer.render(scene, camera)
    },
    stop() {
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    },
  }
}

// Software fallback for browsers with WebGL disabled. Render the same samples
// as depth-ordered strips, including a flat map for complex-plane navigation.
function cpuTerrain(c: HTMLCanvasElement, data: Float32Array) {
  const ctx = c.getContext('2d')!
  const flat = document.createElement('canvas')
  flat.width = fieldW
  flat.height = fieldH
  let previous = -1
  return {
    draw(p: Projection, w: number, h: number) {
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
      }
      ctx.clearRect(0, 0, w, h)
      function color(i: number) {
        const m = Math.hypot(data[i], data[i + 1]),
          a = Math.atan2(data[i + 1], data[i])
        const hue = p.coloring === 1 ? 38 : ((a * 180) / Math.PI + 614) % 360
        return 'hsl(' + hue + ' 88% ' + (p.coloring === 2 ? 55 : clamp(30 + 13 * Math.log(m), 5, 63)) + '%)'
      }
      if (p.tilt < 0.1) {
        if (previous !== p.coloring) {
          previous = p.coloring
          const f = flat.getContext('2d')!
          for (let i = 0; i < fieldW * fieldH; i++) {
            f.fillStyle = color(i * 2)
            f.fillRect(i % fieldW, Math.floor(i / fieldW), 1, 1)
          }
        }
        const a = project(p, w, h, -4, -3.5, 0)
        ctx.drawImage(flat, a.x, a.y, (w * 54) / p.span, (h * 8) / p.depth)
        return
      }
      const row = (i: number, j: number) => {
        const k = 2 * (i + j * fieldW)
        return project(p, w, h, i / 20 - 4, j / 20 - 3.5, relief(Math.hypot(data[k], data[k + 1])))
      }
      const x0 = Math.max(0, Math.floor((p.center + 4 - p.span * 0.8) * 20))
      const x1 = Math.min(fieldW - 1, Math.ceil((p.center + 4 + p.span * 0.8) * 20))
      for (let j = 0; j + 4 < fieldH; j += 4) {
        let a = row(x0, j),
          lowerA = row(x0, j + 4)
        for (let i = x0 + 2; i <= x1; i += 2) {
          const b = row(i, j),
            lowerB = row(i, j + 4)
          ctx.lineWidth = j === 80 && p.line ? 2.5 : 1.2
          ctx.strokeStyle = j === 80 && p.line ? '#fec' : '#fff6'
          ctx.fillStyle = color(2 * (i + j * fieldW))
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
          ctx.lineTo(lowerB.x, lowerB.y)
          ctx.lineTo(lowerA.x, lowerA.y)
          ctx.closePath()
          ctx.fill()
          ctx.lineWidth = 0.7
          ctx.strokeStyle = ctx.fillStyle
          ctx.stroke()
          lowerA = lowerB
          a = b
        }
      }
    },
    stop() {
      ctx.clearRect(0, 0, c.width, c.height)
    },
  }
}
