import * as T from 'three'
import { useEffect, useRef, useState } from 'react'
import { pointer, usePlaying } from './hooks'
import { studio, mesh } from './studio'

const size = 225
export default function Water() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [color, set] = useState(0),
    [play, run] = usePlaying(),
    [power, change] = useState(65)
  const v = useRef({ play, color, power })
  v.current = { play, color, power }
  useEffect(() => {
    const c = ref.current!,
      s = studio(c, 'pool', false)
    if (!s) return
    let a = new Float32Array(size * size),
      b = a.slice()
    const height = new T.DataTexture(a, size, size, T.RedFormat, T.FloatType)
    const tex = new T.TextureLoader().load('/play/sequence.jpg')
    tex.generateMipmaps = false
    tex.minFilter = T.LinearFilter
    const uniforms = {
      heightMap: { value: height },
      photo: { value: tex },
      aspect: { value: 1 },
      power: { value: 0 },
      mixing: { value: 0 },
    }
    mesh(
      s.scene,
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms,
        vertexShader: 'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: `
    varying vec2 st; uniform sampler2D heightMap,photo;
    uniform float power, aspect, mixing;
    float value(vec2 uv){return texture2D(heightMap,uv).x;}
    vec3 surface(vec2 p){
      vec2 f=clamp((p-.5)*vec2(min(1.,aspect*.5625),min(1.,1.7778/aspect))+.5,.001,.999);
      vec3 a=texture2D(photo,(f+vec2(2.,4.))/6.).rgb;
      vec3 b=texture2D(photo,(vec2(1.)-f+vec2(3.,1.))/6.).bgr;
      return mix(a,b,mixing);
    }
    void main(){
      vec2 p=st, d=vec2(1./225.,0.);
      vec2 slope=vec2(value(p-d)-value(p+d),value(p-d.yx)-value(p+d.yx))*power;
      vec3 n=normalize(vec3(slope,1.));
      vec2 f=n.xy*.19;
      vec3 rgb=vec3(surface(p+f*1.18).r,surface(p+f).g,surface(p+f*.86).b);
      float glint=pow(max(0.,dot(n,normalize(vec3(.26,.28,.9)))),38.);
      gl_FragColor=vec4(rgb+vec3(.28,.64,.89)*(1.-n.z)+glint*.66,1.);
    }`,
      }),
    )
    function drop(x: number, y: number) {
      const cx = Math.round(x * size),
        cy = Math.round(y * size)
      for (let i = cx - 7; i < cx + 7; i++)
        for (let j = cy - 7; j < cy + 7; j++) {
          if (i > 1 && i < size - 2 && j > 1 && j < size - 2)
            a[i + size * j] += Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) * 0.18) * 0.5
        }
    }
    c.onpointerdown = c.onpointermove = (e) => {
      const p = pointer({ clientX: e.clientX, clientY: e.clientY, currentTarget: c })
      drop(p.x, 1 - p.y)
    }
    drop(0.35, 0.6)
    drop(0.65, 0.4)
    let last = 0,
      prev = 0,
      acc = 0
    const stop = s.loop((dt, t, aspect) => {
      const { power, play, color } = v.current
      if (color !== prev) {
        drop(0.5, 0.5)
        prev = color
      }
      if (play && t - last > 0.52) {
        drop(0.5 + Math.sin(t * 3) * 0.21, 0.5 + 0.28 * Math.cos(t * 2))
        last = t
      }
      acc += dt
      while (acc >= 1 / 65) {
        for (let i = size + 1; i < a.length - size - 1; i++) {
          if (i % size === 0 || i % size === size - 1) continue
          b[i] = ((a[i - 1] + a[i + 1] + a[i - size] + a[i + size]) * 0.5 - b[i]) * 0.983
        }
        const swap = a
        a = b
        b = swap
        acc -= 1 / 65
      }
      height.image.data = a
      height.needsUpdate = true
      uniforms.aspect.value = aspect
      uniforms.mixing.value += (color - uniforms.mixing.value) * (1 - Math.exp(-dt * 4))
      uniforms.power.value = power * 0.058
    })
    return () => {
      stop()
      tex.dispose()
      height.dispose()
    }
  }, [])
  return (
    <>
      <div className="pg-stage">
        <canvas className="pg-canvas" ref={ref} />
      </div>
      <div className="pg-controls">
        <button onClick={() => set(1 - color)}>Switch light</button>
        <label>
          Depth <input type="range" value={power} onChange={(e) => change(+e.target.value)} />
        </label>
        <button aria-pressed={play} onClick={() => run(!play)}>
          Rain
        </button>
      </div>
    </>
  )
}
