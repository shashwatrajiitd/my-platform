'use client'

import { useEffect, useRef, useState } from 'react'
import { Controls, type ChapterProps } from '../math/shared'
import { Guide, Fact, Source } from './Guide'
import { blackHoleFragment } from './singularityShader'
import { innerOrbit, horizon, lapse, tracePhoton, photonRadius } from './singularityMath'
import { clocks, photonLab } from './singularityInstruments'
import { clamp, ease, fullscreen, overlay } from './stellarFrame'

const tabs = ['Observer', 'Photons', 'Clocks'] as const
const initial = {
  mass: 4.3,
  spin: 0.2,
  distance: 197,
  latitude: 5,
  grid: false,
  angle: -0.39,
  b: 5.36,
  launch: 0,
}
const degree = Math.PI / 180
type Settings = typeof initial
const rg = (mass: number) => 1.476625 * mass

function story(t: number) {
  const s = t % 46
  const raise = ease((s - 1.5) / 7)
  const inward = ease((s - 11) / 13)
  const radius = 130 - 98 * raise - 29.52 * inward
  const step =
    s < 1.5
      ? 'A field of stars'
      : s < 5
        ? 'Starlight bends'
        : s < 11
          ? 'The accretion disk'
          : s < 24
            ? 'Approaching the horizon'
            : s < 33
              ? 'Two clocks'
              : 'Equatorial light paths'
  const hr = s < 33 ? 0 : 1
  return {
    step,
    hr,
    spin: 0.25,
    radius,
    latitude: degree * (6 + 5 * Math.sin(s * 0.19)),
    angle: Math.sin(s * 0.21) * 0.64,
    zoom: 0.88 + inward ** 3 * 1.8,
    curvature: 0,
    glow: ease((s - 5.2) / 3.6),
    opening: 1,
    lens: ease((s - 1.3) / 3.9),
  }
}

export default function Singularity({ mode, paused }: ChapterProps) {
  const ref = useRef<HTMLCanvasElement>(null),
    hud = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLSpanElement>(null)
  const [options, configure] = useState(initial)
  const [tab, select] = useState<(typeof tabs)[number]>('Observer')
  const [fallback, software] = useState(false)
  const active = useRef({ mode, paused, options, tab })
  active.current = { mode, paused, options, tab }
  const dirty = useRef(true)
  useEffect(() => {
    dirty.current = true
  }, [mode, paused, options, tab])
  function patch(p: Partial<Settings>) {
    configure((old) => {
      const next = { ...old, ...p }
      next.distance = Math.max(Math.ceil(2.035 * rg(next.mass)), next.distance)
      return next
    })
  }
  useEffect(() => {
    const canvas = ref.current!,
      front = hud.current!,
      gpu = fullscreen(canvas, blackHoleFragment)
    if (!gpu) software(true)
    const lost = (e: Event) => {
      e.preventDefault()
      software(true)
    }
    canvas.addEventListener('webglcontextlost', lost)
    let x = 0,
      y = 0
    const shoot = (e: PointerEvent) => {
      const r = front.getBoundingClientRect()
      const b = (e.clientY - r.top - r.height * 0.52) / (0.046 * Math.min(r.width, r.height))
      patch({ b: Math.round(1000 * clamp(b, -9, 9)) / 1000, launch: active.current.options.launch + 1 })
    }
    front.onpointerdown = (e) => {
      if (active.current.mode === 'experience') return
      front.setPointerCapture(e.pointerId)
      x = e.clientX
      y = e.clientY
      if (active.current.tab === 'Photons') shoot(e)
    }
    front.onpointermove = (e) => {
      if (!front.hasPointerCapture(e.pointerId)) return
      if (active.current.tab === 'Photons') {
        shoot(e)
        return
      }
      const { latitude, angle } = active.current.options
      patch({
        latitude: clamp(latitude + (e.clientY - y) * 0.18, 1, 78),
        angle: angle + (e.clientX - x) * 0.012,
      })
      x = e.clientX
      y = e.clientY
    }
    let request = 0,
      prior = 0,
      w = 0,
      h = 0,
      time = 0,
      shotTime = 0,
      clockTime = 0
    let key = '',
      priorTab = '',
      path = tracePhoton(0, 5.4)
    const draw = (now: number) => {
      request = requestAnimationFrame(draw)
      const { options: v, mode, paused, tab } = active.current
      const resized = w !== canvas.clientWidth || h !== canvas.clientHeight
      w = canvas.clientWidth
      h = canvas.clientHeight
      if (document.hidden || !w || !h) {
        prior = 0
        return
      }
      const dt = prior ? (now - prior) * 0.001 : 0
      if (!dirty.current && !resized && prior && (paused || dt < 0.03)) {
        if (paused) prior = now
        return
      }
      prior = now
      const step = paused ? 0 : Math.min(0.13, dt)
      time += step
      const auto = mode === 'experience' && !(paused && time === 0)
      const timeline = story(time),
        s = time % 46
      const { radius, latitude, spin, zoom, glow, curvature, opening, angle, lens } = auto
        ? timeline
        : {
            radius: v.distance / rg(v.mass),
            latitude: v.latitude * degree,
            spin: v.spin,
            zoom: 0.95 + 2.54 * ease((13 - v.distance / rg(v.mass)) / 11),
            glow: v.grid ? 0.23 : 1,
            curvature: v.grid ? 1 : 0,
            angle: v.angle,
            opening: 1,
            lens: 1,
          }
      const screen = auto ? (timeline.hr ? 'Photons' : s >= 24 ? 'Clocks' : 'Observer') : tab
      if (priorTab !== screen) {
        clockTime = 0
        priorTab = screen
        key = ''
      }
      const { ctx } = overlay(front)
      let status = ''
      if (screen === 'Photons') {
        const b = auto ? (s < 39 ? 5.1 : 4.45) : v.b
        const id = [spin, b, v.launch].join(':')
        if (id !== key) {
          shotTime = 0
          path = tracePhoton(spin, b)
          key = id
        }
        shotTime += step
        const progress = paused ? 1 : clamp(shotTime / 3.2)
        photonLab(ctx, w, h, spin, b, path, progress)
        status =
          'Photon  /  ' + (progress < 1 ? 'In flight' : path.outcome) + '  ·  b = ' + b.toFixed(3) + ' Rg'
      } else {
        if (gpu)
          gpu.draw(
            {
              radius,
              latitude,
              spin,
              glow,
              zoom,
              curvature,
              angle,
              opening,
              lens,
              time: (time * 4.3) / v.mass,
              edge: horizon(spin),
              inner: innerOrbit(spin),
            },
            dt,
            paused,
          )
        if (screen === 'Clocks') {
          const rate = lapse(radius, spin, latitude)
          clockTime += step
          clocks(ctx, w, h, rate, 60 + ((clockTime * 5) % 600))
          status = 'Relative clock rate  /  ' + (100 * rate).toFixed(2) + '%'
        } else status = auto ? timeline.step : 'Kerr  /  Observer at ' + radius.toFixed(2) + ' Rg'
      }
      if (caption.current && caption.current.textContent !== status) caption.current.textContent = status
      dirty.current = false
    }
    request = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(request)
      gpu?.dispose()
      front.onpointerdown = front.onpointermove = null
      canvas.removeEventListener('webglcontextlost', lost)
    }
  }, [])
  const { spin, mass, distance, latitude, b, grid } = options
  const radius = distance / rg(mass)
  const edge = horizon(spin),
    limit = spin + photonRadius(spin) ** 1.5
  const selectView = (t: (typeof tabs)[number]) => {
    select(t)
    if (t === 'Clocks') patch({ distance: Math.ceil(4.8 * rg(mass)) })
    else if (t === 'Observer') patch({ distance: Math.round(31 * rg(mass)) })
  }
  const panels = (
    <div className="math-row">
      {tabs.map((t) => (
        <button key={t} aria-pressed={tab === t} onClick={() => selectView(t)}>
          {t}
        </button>
      ))}
    </div>
  )
  const photonControls = (
    <>
      <label>
        Impact b · {b.toFixed(3)} Rg
        <input
          type="range"
          min={-9}
          max={9}
          step={0.001}
          value={b}
          onChange={(e) => patch({ b: +e.target.value })}
        />
      </label>
      <div className="math-row">
        <button onClick={() => patch({ b: limit - 0.018 })}>Capture</button>
        <button onClick={() => patch({ b: limit + 0.018 })}>Escape</button>
      </div>
      <button onClick={() => patch({ launch: options.launch + 1 })}>Fire photon</button>
      <small>
        Drag vertically to aim an incoming ray. The solid circle marks the horizon. Dashes mark equatorial
        circular light orbits.
      </small>
    </>
  )
  const range = (
    <label>
      Radius · {distance} million km
      <input
        type="range"
        min={Math.ceil(2.035 * rg(mass))}
        max={430}
        value={distance}
        onChange={(e) => patch({ distance: +e.target.value })}
      />
    </label>
  )
  return (
    <>
      <canvas
        ref={ref}
        className="math-canvas"
        aria-hidden="true"
        style={fallback ? { background: 'center / cover url(/physics/singularity.webp)' } : undefined}
      />
      <canvas ref={hud} className="math-canvas" aria-label="Black hole and equatorial photon experiment" />
      <span className="math-caption">
        <span ref={caption} />
        {fallback && tab !== 'Photons' ? ' · Static sky / WebGL unavailable' : ''}
      </span>
      {mode === 'explore' && (
        <Controls>
          {panels}
          <label>
            Spin a* · {spin.toFixed(2)}
            <input
              type="range"
              min={-0.9}
              max={0.95}
              step={0.01}
              value={spin}
              onChange={(e) => patch({ spin: +e.target.value })}
            />
          </label>
          {tab === 'Photons' ? (
            photonControls
          ) : (
            <>
              <label>
                Mass · {mass.toFixed(1)} million Suns
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.1}
                  value={mass}
                  onChange={(e) => patch({ mass: +e.target.value })}
                />
              </label>
              {range}
              <label>
                Latitude · {latitude.toFixed(0)}°
                <input
                  type="range"
                  min={1}
                  max={78}
                  value={latitude}
                  onChange={(e) => patch({ latitude: +e.target.value })}
                />
              </label>
              <button aria-pressed={grid} onClick={() => patch({ grid: !grid })}>
                Curvature grid
              </button>
              <small>
                {tab === 'Clocks'
                  ? 'One minute far away corresponds to ' +
                    (60 * lapse(radius, spin, latitude * degree)).toFixed(2) +
                    ' seconds at this radius.'
                  : 'Drag to change the viewing angle. The grid follows the equatorial plane through the same curved rays.'}
              </small>
              <small>
                Horizon · {(edge * rg(mass)).toFixed(2)} million km
                <br />
                Disk inner edge · {(innerOrbit(spin) * rg(mass)).toFixed(2)} million km
              </small>
            </>
          )}
          <button
            onClick={() => {
              configure(initial)
              select('Observer')
            }}
          >
            Reset
          </button>
        </Controls>
      )}
      <Guide>
        <div className="math-controls">{panels}</div>
        {tab === 'Observer' && (
          <>
            <Fact
              title="A shadow larger than the horizon"
              equation={String.raw`r_g=\frac{GM}{c^2},\qquad r_+=r_g(1+\sqrt{1-a_*^2})`}
            >
              The event horizon is a one-way boundary. The dark patch in this image is a shadow, enlarged by
              the deflection of rays. Turn on the grid to see how the same patch of gas can appear in multiple
              places.
            </Fact>
            <button aria-pressed={grid} onClick={() => patch({ grid: !grid })}>
              Curvature grid
            </button>
            <Fact title="The arc above the disk">
              Light from the far side can travel over or under the hole. The smaller arcs are higher-order
              images. Approaching gas looks brighter because its light shifts toward higher frequencies.
            </Fact>
          </>
        )}
        {tab === 'Photons' && (
          <>
            <Fact title="The capture threshold" equation={String.raw`u''+u=3u^2,\quad u=\frac{r_g}{r}`}>
              For zero spin, the equation uses azimuth as the independent variable. Light can orbit at three
              gravitational radii. That orbit is unstable. Changing the impact parameter by a tiny amount can
              switch escape to capture.
            </Fact>
            <div className="math-controls">{photonControls}</div>
            <Fact title="Looking down on the orbit">
              The experiment integrates equatorial Kerr null geodesics using a fourth-order Runge–Kutta
              method. Spin separates the two circular photon orbits. The line shows spatial coordinates, and
              animation speed is illustrative.
            </Fact>
          </>
        )}
        {tab === 'Clocks' && (
          <>
            <Fact
              title="A slower clock"
              equation={String.raw`\frac{d\tau}{dt}=\sqrt{1-\frac{2r_g}{r}}\quad(a_*=0)`}
            >
              The closer clock is held at a fixed radius. Compare its accumulated proper time with time far
              away. The equation gives the nonrotating case. The instrument includes frame dragging through
              the Kerr lapse for a zero-angular-momentum observer.
            </Fact>
            <div className="math-controls">{range}</div>
            <Fact title="A family of observers">
              Both dials start with one minute on the distant clock. Moving the slider recomputes the whole
              comparison at the selected radius. The comparison uses a series of hovering frames. Close to the
              horizon the camera tilts outward to keep the narrowing patch of visible sky in frame.
            </Fact>
          </>
        )}
        <Fact title="Model and limits">
          The GPU integrates light paths backward through the Kerr geometry. A thin circular disk begins at
          the innermost stable prograde orbit for positive spin. The sky, gas texture, halo and colors are
          procedural. Finite steps limit precision close to the photon ring.
        </Fact>
        <Source href="https://svs.gsfc.nasa.gov/13326">Watch NASA’s accretion disk visualization</Source>
        <Source href="https://duetosymmetry.com/tool/kerr-isco-calculator/">
          Explore the inner stable orbit
        </Source>
        <Source href="https://arxiv.org/abs/2305.07771">Read about Kerr geodesics</Source>
      </Guide>
    </>
  )
}
