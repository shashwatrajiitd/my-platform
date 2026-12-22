import { useMusicFocus } from '../audio/Music'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Controls, type ChapterProps } from '../math/shared'
import { Fact, Guide, Source } from './Guide'
import { defaultBinary, samples, waveform, type Binary } from './rippleSignal'
import { mountRipples } from './rippleStage'

const presets: [string, Binary][] = [
  ['36 + 29', { ...defaultBinary }],
  ['12 + 10', { primary: 12, secondary: 10, start: 13, spin: 0.45 }],
  ['80 + 40', { primary: 80, secondary: 40, start: 11, spin: -0.45 }],
]
const sliders: [keyof Binary, string, number, number, number][] = [
  ['primary', 'Mass A · M☉', 10, 90, 1],
  ['secondary', 'Mass B · M☉', 10, 90, 1],
  ['start', 'Separation · GM/c²', 9, 15, 0.1],
  ['spin', 'Aligned spin', -0.9, 0.9, 0.05],
]
type Audio = { node: AudioBufferSourceNode; engine: AudioContext; start: number }
export default function Ripples({ mode, paused }: ChapterProps) {
  const canvas = useRef<HTMLCanvasElement>(null),
    display = useRef<HTMLCanvasElement>(null),
    graph = useRef<HTMLCanvasElement>(null)
  const caption = useRef<HTMLSpanElement>(null),
    scrubber = useRef<HTMLInputElement>(null)
  const [binary, change] = useState(defaultBinary),
    [cross, polarize] = useState(false)
  const [detector, observe] = useState(false),
    [angle, orient] = useState(0)
  const [speed, rate] = useState(1),
    [seek, move] = useState({ to: 0 }),
    [playing, play] = useState(true)
  const [speaking, announce] = useState(false),
    [error, fail] = useState(false)
  useMusicFocus(speaking)
  const signal = useMemo(() => waveform(binary), [binary])
  const audio = useRef<Audio>(),
    position = useRef(0)
  function mute() {
    const last = audio.current
    if (last) {
      audio.current = undefined
      last.node.onended = null
      last.node.stop()
      void last.engine.close()
    }
    announce(false)
  }
  function to(p: number, run = false) {
    mute()
    move({ to: p })
    play(run)
  }
  function hear() {
    if (speaking) {
      mute()
      return
    }
    fail(false)
    try {
      const engine = new AudioContext()
      const values = samples(signal, engine.sampleRate, cross)
      const data = engine.createBuffer(1, values.length, engine.sampleRate)
      data.getChannelData(0).set(values)
      const node = engine.createBufferSource()
      node.buffer = data
      node.connect(engine.destination)
      const start = engine.currentTime + 0.04
      audio.current = { node, engine, start }
      void engine.resume().catch(() => {
        if (audio.current?.engine === engine) {
          fail(true)
          mute()
        }
      })
      node.onended = () => {
        if (audio.current?.node !== node) return
        audio.current = undefined
        void engine.close()
        announce(false)
        move({ to: 1 })
        play(false)
      }
      node.start(start)
      announce(true)
    } catch {
      mute()
      fail(true)
    }
  }
  useEffect(() => {
    if (paused) mute()
  }, [paused])
  useEffect(
    () => () => {
      const last = audio.current
      if (last) {
        last.node.onended = null
        void last.engine.close()
      }
    },
    [],
  )
  useEffect(() => {
    if (mode === 'experience') {
      mute()
      observe(false)
      move({ to: 0 })
      play(true)
    }
  }, [mode])
  const ui = {
    binary,
    signal,
    cross,
    detector,
    angle,
    speed,
    paused,
    playing,
    seek,
    audio: () => (audio.current ? Math.max(0, audio.current.engine.currentTime - audio.current.start) : null),
    echo: (p: number) => {
      position.current = p
      if (scrubber.current) scrubber.current.value = String(p)
    },
  }
  const live = useRef(ui)
  live.current = ui
  useEffect(
    () =>
      mountRipples(canvas.current!, display.current!, graph.current!, caption.current!, () => live.current),
    [],
  )
  function selectPolar(next: boolean) {
    mute()
    polarize(next)
    orient(next ? 45 : 0)
  }
  const views = (
    <div className="math-row" style={{ display: 'flex', gap: 6 }}>
      <button aria-pressed={!detector} onClick={() => observe(false)}>
        Binary
      </button>
      <button aria-pressed={detector} onClick={() => observe(true)}>
        LIGO
      </button>
    </div>
  )
  const sound = (
    <button onClick={hear} disabled={paused}>
      {error ? 'Retry sound' : speaking ? 'Stop sound' : 'Hear chirp'}
    </button>
  )
  return (
    <>
      <canvas
        className="math-canvas"
        ref={canvas}
        aria-label="A glowing grid deforms around two merging black holes. Drag to rotate."
      />
      <canvas
        ref={display}
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      />
      <div className="math-caption" style={{ width: 'min(88%,450px)' }}>
        <canvas
          ref={graph}
          style={{ width: '100%', height: 'clamp(30px,5vh,48px)', display: 'block', marginBottom: 6 }}
          aria-label="Modeled strain with current time highlighted"
        />
        <span ref={caption} />
      </div>
      <Controls>
        {views}
        <div className="math-row">
          {presets.map(([name, config]) => (
            <button
              key={name}
              onClick={() => {
                change(config)
                to(0, true)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {sliders.map(([key, label, min, max, step]) => (
          <label key={key}>
            {label} · {binary[key]}
            <input
              type="range"
              aria-label={label}
              min={min}
              max={max}
              step={step}
              value={binary[key]}
              onChange={(e) => {
                mute()
                change({ ...binary, [key]: +e.target.value })
              }}
            />
          </label>
        ))}
        <div className="math-row">
          <button aria-pressed={!cross} onClick={() => selectPolar(false)}>
            + Plus
          </button>
          <button aria-pressed={cross} onClick={() => selectPolar(true)}>
            × Cross
          </button>
        </div>
        {detector && (
          <label>
            Arm orientation · {angle}°
            <input type="range" min="0" max="90" value={angle} onChange={(e) => orient(+e.target.value)} />
          </label>
        )}
        <label>
          Merger timeline
          <input
            type="range"
            ref={scrubber}
            min="0"
            max="1"
            step=".001"
            defaultValue={position.current}
            onChange={(e) => to(+e.target.value)}
          />
        </label>
        <label>
          Film speed · {speed.toFixed(2)}×
          <input
            type="range"
            min=".1"
            max="2"
            step=".05"
            value={speed}
            onChange={(e) => rate(+e.target.value)}
          />
        </label>
        <div className="math-row">
          <button onClick={() => to(!playing && position.current >= 1 ? 0 : position.current, !playing)}>
            {playing ? 'Hold' : 'Run'}
          </button>
          <button onClick={() => to(0, true)}>Restart</button>
          {sound}
        </div>
        <small>
          {paused ? 'Resume motion to hear the waveform. ' : ''}The film stretches time near merger. The
          synthesized chirp takes {(1000 * signal.duration).toFixed(0)} ms at source speed.
        </small>
      </Controls>
      <Guide>
        {views}
        <div className="math-row" style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 10 }}>
          {['Inspiral', 'Merger', 'Ringdown'].map((s, i) => (
            <button key={s} onClick={() => to([0.17, 0.772, 0.835][i])}>
              {s}
            </button>
          ))}
          <button onClick={() => to(0, true)}>Replay</button>
          {sound}
        </div>
        <Fact title="A changing quadrupole" equation={String.raw`G_{\mu\nu}=\frac{8\pi G}{c^4}T_{\mu\nu}`}>
          Einstein’s equation connects spacetime geometry to energy and momentum. The rotating pair changes
          its mass quadrupole twice per orbit, sending transverse disturbances outward. Height on the grid
          exaggerates strain. Real space has no physical sheet bending beneath the holes.
        </Fact>
        <Fact
          title="Why the pitch climbs"
          equation={String.raw`\dot r=-\frac{64G^3m_1m_2M}{5c^5 r^3},\quad f=\frac1\pi\sqrt{\frac{GM}{r^3}}`}
        >
          Gravitational radiation carries energy away. In this circular, leading-order model, shrinking
          separation drives a rising gravitational-wave frequency. The current pair has a chirp mass of{' '}
          {signal.chirpMass.toFixed(1)} solar masses.
        </Fact>
        <Fact
          title="One horizon remains"
          equation={String.raw`h(t)\propto e^{-t/\tau}\cos(2\pi f_{22}t+\phi)`}
        >
          A smooth illustrative plunge connects the inspiral to a fitted Kerr ringdown. The estimated remnant
          sets a {signal.ringHz.toFixed(0)} Hz tone with a {(signal.decay * 1000).toFixed(1)} ms decay time.
          Spin alters the matching radius and final spin estimate. The soundtrack uses synthetic strain at
          physical speed. This is an educational approximation, with no detector recording or full relativity
          solver.
        </Fact>
        <Fact
          title="Two perpendicular rulers"
          equation={String.raw`\frac{\Delta L}{L}=h_+\cos 2\theta+h_\times\sin 2\theta`}
        >
          A passing wave alternately stretches and compresses LIGO’s perpendicular 4 km arms. Choose LIGO
          above to see a test ring and exaggerated differential response. For a wave arriving overhead,
          rotating the detector by 45° exchanges sensitivity to the two polarizations.
        </Fact>
        <Source href="https://arxiv.org/abs/1608.01940">The physics of GW150914</Source>
        <Source href="https://arxiv.org/abs/gr-qc/0512160">Berti, Cardoso &amp; Will · Ringdown fits</Source>
        <Source href="https://www.ligo.caltech.edu/page/what-is-interferometer">
          LIGO · How interferometers work
        </Source>
        <Source href="https://www.ligo.caltech.edu/LA/video/ligo20250910v1">
          Video · Listen to two LIGO detections
        </Source>
      </Guide>
    </>
  )
}
