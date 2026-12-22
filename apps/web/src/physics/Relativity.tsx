'use client'

import { useEffect, useRef, useState } from 'react'
import { Controls, type ChapterProps } from '../math/shared'
import { Guide, Fact, Source } from './Guide'
import { craftScene } from './relativityCraft'
import { simplifiedFlight } from './relativityFallback'
import { drawTelemetry } from './relativityInstruments'
import {
  aberrate,
  doppler,
  labels,
  lorentz,
  original,
  percentage,
  speeds,
  twins,
  type Frame,
  type View,
} from './relativityTheory'
import { clamp, ease, overlay } from './stellarFrame'

function story(t: number): View {
  const p = t % 49
  if (p < 21) return { ...original, beta: 1 - 10 ** (-6 * ease((p - 2) / 18)) }
  if (p < 31) return { ...original, scene: 'Length', beta: 0.96, aboard: p < 23, optical: p < 27 }
  return { ...original, scene: 'Twins', beta: 0.9, progress: clamp((p - 31) / 16) }
}

export default function Relativity({ mode, paused }: ChapterProps) {
  const ref = useRef<HTMLCanvasElement>(null),
    hud = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLSpanElement>(null)
  const [options, set] = useState(original)
  const [running, play] = useState(false)
  const [fallback, software] = useState(false)
  const data = useRef({ mode, paused, options, running })
  data.current = { mode, paused, options, running }
  const dirty = useRef(true)
  useEffect(() => {
    dirty.current = true
  }, [mode, paused, options, running])
  useEffect(() => {
    const canvas = ref.current!,
      front = hud.current!,
      scope = craftScene(canvas)
    if (!scope) software(true)
    const lost = (e: Event) => {
      e.preventDefault()
      software(true)
    }
    canvas.addEventListener('webglcontextlost', lost)
    let yaw = 0,
      x = 0
    front.onpointerdown = (e) => {
      x = e.clientX
      front.setPointerCapture(e.pointerId)
    }
    front.onpointermove = (e) => {
      if (front.hasPointerCapture(e.pointerId)) {
        yaw += (e.clientX - x) * 0.011
        x = e.clientX
        dirty.current = true
      }
    }
    let request = 0,
      t = 0,
      last = 0,
      clock = 0,
      far = 0,
      prevOverride = -1,
      priorFrame = '',
      duration = 0
    let lastW = 0,
      lastH = 0,
      wasClean = false
    const draw = (now: number) => {
      request = requestAnimationFrame(draw)
      const { mode, paused, options, running } = data.current
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (!w || !h || document.hidden) {
        last = 0
        return
      }
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0
      const clean = !!canvas.closest('.mx-clean')
      if (
        !dirty.current &&
        last &&
        w === lastW &&
        h === lastH &&
        clean === wasClean &&
        (paused || dt < 0.021)
      ) {
        if (paused) last = now
        return
      }
      lastW = w
      lastH = h
      wasClean = clean
      last = now
      dirty.current = false
      const step = paused ? 0 : dt
      t += step
      const auto = mode === 'experience' && !(paused && t === 0)
      const v = auto ? story(t) : { ...options }
      const key = mode + v.scene
      if (priorFrame !== key || (!auto && prevOverride !== v.beta)) {
        clock = 0
        far = 0
        priorFrame = key
        prevOverride = v.beta
        duration = 0
      }
      let status = ''
      if (v.scene === 'Twins') {
        if (!auto && running && step) {
          v.progress = clamp(options.progress + step / 16)
          data.current.options = { ...v }
          set(v)
          if (v.progress === 1) play(false)
        }
        const trip = twins(v.beta, v.progress)
        clock = v.progress
        far = trip.earth
        status = clock === 1 ? 'Reunion' : trip.returning ? 'Inbound' : 'Outbound'
      } else {
        duration += step
        clock = duration / 20
        if (auto) far += (step / 20) * lorentz(v.beta)
        else far = clock * lorentz(v.beta)
        status =
          (v.scene === 'Length' ? (v.optical ? 'Optical' : 'Simultaneous') : 'Forward sky') +
          '  /  ' +
          (v.aboard ? 'Ship' : 'Earth') +
          ' frame'
      }
      if (scope) scope.draw(v, t, yaw)
      else simplifiedFlight(canvas, v, t, yaw)
      const overlayState = overlay(front)
      drawTelemetry(overlayState.ctx, w, h, v, t, clock, far, clean)
      if (caption.current) {
        const str = status + '  ·  γ ' + lorentz(v.beta).toFixed(2)
        if (caption.current.textContent !== str) caption.current.textContent = str
      }
    }
    request = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(request)
      scope?.dispose()
      front.onpointerdown = front.onpointermove = null
      canvas.removeEventListener('webglcontextlost', lost)
    }
  }, [])
  const { scene, beta, aboard, optical, cone, progress } = options
  const gamma = lorentz(beta)
  const change = (patch: Partial<View>) => set((prev) => ({ ...prev, ...patch }))
  const select = (scene: Frame) => {
    change({ scene, aboard: scene !== 'Length', progress: scene === 'Twins' ? 0.25 : 0 })
    play(false)
  }
  const panels = (
    <div className="math-row">
      {labels.map((t) => (
        <button key={t} aria-pressed={scene === t} onClick={() => select(t)}>
          {t}
        </button>
      ))}
    </div>
  )
  const observer = (
    <div className="math-row">
      <button aria-pressed={aboard} onClick={() => change({ aboard: true })}>
        Ship frame
      </button>
      <button aria-pressed={!aboard} onClick={() => change({ aboard: false })}>
        Earth frame
      </button>
    </div>
  )
  const speed = (
    <label>
      Velocity · {percentage(beta)} of c
      <input
        aria-label="Velocity"
        type="range"
        min={0}
        max={6}
        step={0.001}
        value={-Math.log10(1 - beta)}
        onChange={(e) => change({ beta: 1 - 10 ** -Number(e.target.value) })}
      />
    </label>
  )
  const length = (
    <div className="math-row">
      <button aria-pressed={optical} onClick={() => change({ optical: true })}>
        Optical
      </button>
      <button aria-pressed={!optical} onClick={() => change({ optical: false })}>
        Measured
      </button>
    </div>
  )
  const journey = (
    <>
      <label>
        Ship year · {progress.toFixed(3)}
        <input
          type="range"
          min={0}
          max={1}
          step={0.001}
          value={progress}
          onChange={(e) => {
            play(false)
            change({ progress: +e.target.value })
          }}
        />
      </label>
      <div className="math-row">
        <button
          onClick={() => {
            if (progress >= 1) change({ progress: 0 })
            play(!running)
          }}
        >
          {running ? 'Hold trip' : progress >= 1 ? 'Replay trip' : 'Run trip'}
        </button>
        <button aria-pressed={cone} onClick={() => change({ cone: !cone })}>
          Light cones
        </button>
      </div>
    </>
  )
  const table = (
    <table>
      <thead>
        <tr>
          <th>Speed</th>
          <th>Ship</th>
          <th>Earth</th>
        </tr>
      </thead>
      <tbody>
        {speeds.map((v) => (
          <tr key={v}>
            <td>
              <button
                aria-label={'Set speed to ' + percentage(v)}
                aria-pressed={beta === v}
                onClick={() => change({ beta: v })}
              >
                {percentage(v)}
              </button>
            </td>
            <td>1 yr</td>
            <td>{lorentz(v).toFixed(2)} yr</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
  const showing = twins(beta, progress)
  return (
    <>
      <canvas ref={ref} aria-hidden="true" className="math-canvas" />
      <canvas ref={hud} aria-label="Relativistic flight instruments" className="math-canvas" />
      <div className="math-caption">
        <span ref={caption} />
        {fallback && ' · Simplified / WebGL unavailable'}
      </div>
      {mode === 'explore' && (
        <Controls>
          {panels}
          {observer}
          {speed}
          <small>
            At this speed, one year on the ship spans {gamma.toFixed(2)} years in the Earth frame. The slider
            gives more room to speeds close to light.
          </small>
          {scene === 'Flight' && (
            <>
              <div className="math-row">
                <button
                  aria-pressed={options.doppler}
                  disabled={!aboard}
                  onClick={() => change({ doppler: !options.doppler })}
                >
                  Doppler
                </button>
                <button
                  aria-pressed={options.beam}
                  disabled={!aboard}
                  onClick={() => change({ beam: !options.beam })}
                >
                  Beaming
                </button>
              </div>
              <small>
                {aboard
                  ? 'Forward frequency ×' +
                    doppler(beta, 1).toFixed(2) +
                    '. A star originally sideways now appears ' +
                    ((Math.acos(aberrate(beta, 0)) * 180) / Math.PI).toFixed(2) +
                    '° from the nose.'
                  : 'The stars stay in their rest frame while the passing ship is shown at closest approach.'}
              </small>
            </>
          )}
          {scene === 'Length' && (
            <>
              {length}
              <small>
                The ship is 100 m at rest. In this frame the simultaneous length is{' '}
                {(100 / (aboard ? 1 : gamma)).toFixed(3)} m. Optical mode includes light travel time to the
                lens.
              </small>
            </>
          )}
          {scene === 'Twins' && (
            <>
              {journey}
              <small>
                The gold traveler turns halfway through one ship year. The dashed line marks simultaneous
                events for the selected observer. Earth receives the traveler after {gamma.toFixed(2)} years.
              </small>
            </>
          )}
          <button
            onClick={() => {
              set(original)
              play(false)
            }}
          >
            Reset flight
          </button>
        </Controls>
      )}
      <Guide>
        <div className="math-controls">
          {panels}
          {observer}
          {speed}
        </div>
        {scene === 'Flight' && (
          <>
            <Fact
              title="The sky folds forward"
              equation={String.raw`\cos\theta'=\frac{\cos\theta+\beta}{1+\beta\cos\theta}`}
            >
              Choose the ship frame. As speed rises, even stars once beside the ship move toward the nose.
              Their apparent direction changes because the observer moves through the light.
            </Fact>
            <Fact
              title="Why the stars change color"
              equation={String.raw`D=\gamma(1+\beta\cos\theta),\quad I'=D^4 I`}
            >
              An approaching source shifts toward higher frequencies. Bolometric intensity along a ray scales
              with the fourth power of the Doppler factor. This illustration maps the shift into visible
              colors and caps brightness for a screen.
            </Fact>
          </>
        )}
        {scene === 'Length' && (
          <>
            <Fact title="A ruler and a camera" equation={String.raw`L=L_0/\gamma`}>
              In the Earth frame, compare the two modes. A ruler uses the simultaneous positions of the ends.
              A picture collects photons that arrive together after traveling different distances. The passing
              ship can look rotated.
            </Fact>
            <div className="math-controls">{length}</div>
            <Fact
              title="Emission times"
              equation={String.raw`c(t_{\rm obs}-t_{\rm emit})=|\mathbf x_{\rm obs}-\mathbf x_{\rm emit}|`}
            >
              For each vertex, the optical view solves the light travel equation at closest approach. The gold
              bar always represents simultaneous length. Surface lighting is illustrative.
            </Fact>
          </>
        )}
        {scene === 'Twins' && (
          <>
            <Fact
              title="One year away"
              equation={String.raw`t'=\gamma(t-\beta x),\quad x'=\gamma(x-\beta t)`}
            >
              The plot uses Earth coordinates and units with c = 1. Blue marks Earth and gold marks the ship.
              The shading is the local light cone. The dashed line shows which Earth event the chosen frame
              calls simultaneous.
            </Fact>
            <div className="math-controls">{journey}</div>
            <Fact title="The turn changes simultaneity">
              The ship reverses instantaneously after half a ship year. Its assigned Earth time jumps between
              inertial frames. That assignment is distinct from what a telescope receives. At the selected
              event, the ship assigns Earth a time of {showing.now.toFixed(3)} years.
            </Fact>
          </>
        )}
        <Fact
          title="One ship year at constant speed"
          equation={String.raw`\Delta t=\gamma\Delta\tau,\quad\gamma=(1-\beta^2)^{-1/2}`}
        >
          Select any speed below. Earth time refers to an inertial coordinate frame. The flight clocks show
          elapsed times, without signal delay.
        </Fact>
        {table}
        <Source href="https://www.einstein-online.info/en/spotlight/Twins/">
          Einstein Online · The travelling twins
        </Source>
        <Source href="https://math.ucr.edu/home/baez/physics/Relativity/SR/Spaceship/spaceship.html">
          What a relativistic traveler sees
        </Source>
        <Source href="https://www.youtube.com/watch?v=hTxWAQGgeQw">
          Watch MinutePhysics · Spacetime diagrams
        </Source>
      </Guide>
    </>
  )
}
