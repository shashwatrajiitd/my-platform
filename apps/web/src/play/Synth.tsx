import { useMusicFocus } from '../audio/Music'
import * as T from 'three'
import { useEffect, useRef, useState } from 'react'
import { studio, tau } from './studio'

function synth() {
  const audio = new AudioContext()
  const analyser = audio.createAnalyser(),
    pan = audio.createStereoPanner()
  analyser.fftSize = 512
  analyser.smoothingTimeConstant = 0.67
  pan.connect(analyser)
  analyser.connect(audio.destination)
  const data = new Uint8Array(analyser.frequencyBinCount)
  return {
    audio,
    pan,
    play(frequency: number) {
      const tone = audio.createOscillator(),
        level = audio.createGain(),
        now = audio.currentTime
      tone.type = 'triangle'
      tone.frequency.value = frequency
      level.gain.setValueAtTime(0.0001, now)
      level.gain.exponentialRampToValueAtTime(0.15, now + 0.024)
      level.gain.exponentialRampToValueAtTime(0.0001, now + 1.22)
      tone.connect(level)
      level.connect(pan)
      tone.start()
      tone.stop(now + 1.3)
    },
    energy() {
      analyser.getByteFrequencyData(data)
      return Math.max(...data.subarray(1, 13)) / 255
    },
  }
}
const melody = [130.81, 196, 329.63, 246.94, 392, 196, 293.66, 164.81]
export default function Synth() {
  const [notice,notify] = useState('')
  const ref = useRef<HTMLCanvasElement>(null),
    sound = useRef<ReturnType<typeof synth>>()
  const [on, start] = useState(false),
    [step, advance] = useState(-1),
    [balance, move] = useState(0),
    [notes, set] = useState([true, true, true, false, true, true, false, true])
  useMusicFocus(on)
  const enabled = useRef(notes)
  enabled.current = notes
  useEffect(() => {
    const s = studio(ref.current!, 'synth', false)
    if (!s) return
    const positions = new Float32Array(42000 * 3)
    for (let i = 0; i < positions.length; i += 3) {
      positions[i] = Math.random() * tau
      positions[i + 1] = Math.random() * tau
      positions[i + 2] = Math.random() ** 2
    }
    const uniforms = { time: { value: 0 }, pulse: { value: 0 } }
    const particles = new T.Points(
      new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(positions, 3)),
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `uniform float time,pulse;
    varying vec3 color;
    void main(){
      float u=position.x,v=position.y,t=time*.5;
      float r=.88+.25*cos(3.*u+t)+pulse*.22;
      float a=(.22+.14*sin(5.*u+t)+pulse*.35)*position.z;
      vec3 p=vec3((r+a*cos(v))*cos(u),(r+a*cos(v))*sin(u),.46*cos(2.*u+t)+a*sin(v));
      p+=.1*sin(vec3(p.y,p.z,p.x)*7.+t*2.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=1.35+1.75*position.z+pulse;
      color=mix(vec3(.17,.42,1.),vec3(1.,.14,.38),sin(u*2.+t)*.5+.5);
    }`,
        fragmentShader: `varying vec3 color; void main(){gl_FragColor=vec4(color,.64*max(0.,1.-2.*length(gl_PointCoord-.5)));}`,
      }),
    )
    particles.frustumCulled = false
    s.scene.add(particles)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    return s.loop((dt, _, aspect) => {
      if (!reduced || sound.current) uniforms.time.value += dt
      uniforms.pulse.value = sound.current?.energy() || 0
      particles.rotation.set(0.45, Math.sin(uniforms.time.value * 0.37) * 0.7, uniforms.time.value * 0.23)
      s.camera.position.z = 6.45 / Math.min(1, aspect)
    })
  }, [])
  useEffect(() => {
    if (!on) return
    let i = 0
    const tick = () => {
      if (document.hidden) return
      if (enabled.current[i]) sound.current?.play(melody[i])
      advance(i)
      i = (i + 1) % 8
    }
    tick()
    const timer = setInterval(tick, 290)
    return () => {
      clearInterval(timer)
      const device = sound.current
      sound.current = undefined
      if (device && device.audio.state !== 'closed') void device.audio.close().catch(() => {})
    }
  }, [on])
  function toggle() {
    if (!on) {
      notify('')
      try {
        const device = synth()
        sound.current = device
        device.pan.pan.value = balance
        // WebKit can reject a pending resume if the listener stops immediately.
        void device.audio.resume().catch(() => {
          if (sound.current !== device) return
          notify('Audio is unavailable. Check playback permissions and try again.')
          start(false)
        })
      } catch {
        notify('Audio is unavailable in this browser.')
        return
      }
    }
    start(!on)
    advance(-1)
  }
  return (
    <>
      <div className="pg-stage">
        <canvas ref={ref} className="pg-canvas" />
        <div className="pg-sequence">
          {notes.map((active, i) => (
            <button
              key={i}
              aria-current={i === step}
              aria-label={'Note ' + (i + 1)}
              aria-pressed={active}
              onClick={() => set(notes.map((n, k) => (k === i ? !n : n)))}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
      <div className="pg-controls">
        {notice && <span role="status">{notice}</span>}
        <button className="pg-hot" onClick={toggle}>
          {on ? 'Stop sound' : 'Start sound'}
        </button>
        <label>
          Pan{' '}
          <input
            type="range"
            value={balance}
            min={-1}
            max={1}
            step={0.01}
            onChange={(e) => {
              move(+e.target.value)
              if (sound.current) sound.current.pan.pan.value = +e.target.value
            }}
          />
        </label>
      </div>
    </>
  )
}
