import { useEffect, useMemo, useRef, useState } from 'react'
import { Controls, type ChapterProps } from '../math/shared'
import { clamp } from '../math/chaosStage'
import { Fact, Guide, Source } from './Guide'
import { cosmology, epochs, scales, cosmologies, timeLabel, type Expansion } from './cosmosModel'
import { mountCosmos } from './cosmosStage'

function ExpansionPlot({ model, now }: { model: Expansion; now: number }) {
  const x = (t: number) => 8 + (264 * t) / 32
  const y = (a: number) => 106 - Math.min(102, a * 25)
  const path = (m: Expansion) =>
    Array.from({ length: 129 }, (_, j) => (j ? 'L' : 'M') + x(j / 4) + ' ' + y(m.scale(j / 4))).join('')
  return (
    <div style={{ color: '#bac0cf', font: '12px Plex, monospace' }}>
      <svg
        viewBox="0 0 280 129"
        width="100%"
        aria-label="Expansion over the first 32 billion years. The dotted line shows a matter-only universe."
      >
        <path d="M8 4V106H272 M8 81H272" stroke="#fff3" fill="none" />
        <path d={path(cosmology(model.hubble, 1))} stroke="#aaaabb" strokeDasharray="3 4" fill="none" />
        <path d={path(model)} stroke="#ffc18b" strokeWidth="2" fill="none" />
        <circle r="4" cx={x(Math.min(now, 32))} cy={y(model.scale(Math.min(now, 32)))} fill="#ff9054" />
        <g fontSize="10" fill="currentColor">
          <text x="8" y="120">
            0
          </text>
          <text x="227" y="120">
            32 Gyr
          </text>
          <text x="11" y="76">
            a = 1
          </text>
        </g>
      </svg>
      <small>Dashed line · Matter only</small>
    </div>
  )
}

const pages = ['History', 'Scale', 'N-body']
export default function Cosmos({ mode, paused }: ChapterProps) {
  const ref = useRef<HTMLCanvasElement>(null),
    caption = useRef<HTMLSpanElement>(null)
  const [track, jump] = useState({ page: 0, p: mode === 'experience' ? 0 : 6 })
  const [auto, run] = useState(mode === 'experience'),
    [matter, visible] = useState(true),
    [dark, shadow] = useState(true)
  const [hubble, expand] = useState(67.4),
    [omega, setOmega] = useState(0.315),
    [gravity, pull] = useState(1)
  const [restart, reset] = useState(0),
    [speed, rate] = useState(1)
  const model = useMemo(() => cosmology(hubble, omega), [hubble, omega])
  const { page, p } = track
  const end = page === 0 ? 8 : 6
  const i = Math.round(p)
  const time = model.time(page === 0 ? p : 7)
  const entries = page === 0 ? epochs.map((x) => x[0]) : scales
  function scrub(amount: number) {
    run(false)
    jump(({ page, p }) => ({ page, p: clamp(p + amount, 0, page === 0 ? 8 : 6) }))
  }
  const settings = { page, p, model, gravity, paused, restart, matter, dark, speed, scrub }
  const live = useRef(settings)
  live.current = settings
  useEffect(() => mountCosmos(ref.current!, caption.current!, () => live.current), [])
  useEffect(() => {
    if (mode === 'experience') {
      jump({ page: 0, p: live.current.paused ? 6 : 0 })
      run(true)
    } else run(false)
  }, [mode])
  useEffect(() => {
    if (paused || !auto || page === 2) return
    let last = performance.now(),
      raf = 0,
      hold = 0
    function tick(now: number) {
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - last) / 1000, 0.06)
      last = now
      if (document.hidden) return
      const current = live.current
      const max = current.page === 0 ? 8 : 6
      if (current.p >= max) {
        hold += dt
        if (hold >= 2) {
          hold = 0
          jump({ page: 1 - current.page, p: 0 })
        }
      } else jump({ page: current.page, p: Math.min(max, current.p + dt * speed * 0.28) })
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [auto, paused, speed, page])
  function go(index: number, position: number) {
    run(false)
    jump({ page: index, p: position })
    if (index === 2) reset((x) => x + 1)
  }
  const selector = (
    <div className="math-row" style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
      {pages.map((name, n) => (
        <button key={name} aria-pressed={page === n} onClick={() => go(n, n === 0 ? 6 : 0)}>
          {name}
        </button>
      ))}
    </div>
  )
  const controls = (
    <>
      {selector}
      {page !== 2 && (
        <>
          <label>
            {page === 0 ? 'Epoch' : 'Distance scale'}
            <select
              aria-label={page === 0 ? 'Epoch' : 'Distance scale'}
              value={i}
              onChange={(e) => go(page, +e.target.value)}
            >
              {entries.map((title, k) => (
                <option key={title} value={k}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <input
            type="range"
            aria-label={page === 0 ? 'Cosmic time' : 'Zoom across scales'}
            min="0"
            max={end}
            step=".01"
            value={p}
            onChange={(e) => go(page, +e.target.value)}
          />
          <div className="math-row">
            <button onClick={() => run((x) => !x)} aria-pressed={auto}>
              {auto ? 'Hold' : 'Travel'}
            </button>
            <button onClick={() => go(page, 0)}>Start over</button>
          </div>
          {(page === 0 || p >= 2) && (
            <div className="math-row">
              <button
                aria-pressed={matter}
                onClick={() => {
                  if (matter && !dark) shadow(true)
                  visible(!matter)
                }}
              >
                Visible matter
              </button>
              <button
                aria-pressed={dark}
                onClick={() => {
                  if (dark && !matter) visible(true)
                  shadow(!dark)
                }}
              >
                Dark matter
              </button>
            </div>
          )}
        </>
      )}
      {page === 0 && (
        <>
          <label>
            Expansion history
            <select
              value={cosmologies.findIndex(([, h, o]) => h === hubble && o === omega)}
              onChange={(e) => {
                const [, h, o] = cosmologies[+e.target.value]
                expand(h)
                setOmega(o)
              }}
            >
              <option disabled value="-1">
                Custom
              </option>
              {cosmologies.map(([name], j) => (
                <option key={name} value={j}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            H₀ · {hubble.toFixed(1)} km/s/Mpc
            <input
              type="range"
              min={52}
              max={85}
              step=".1"
              value={hubble}
              onChange={(e) => expand(+e.target.value)}
            />
          </label>
          <label>
            Ωₘ · {omega.toFixed(3)}
            <input
              type="range"
              min=".1"
              max="1"
              step=".005"
              value={omega}
              onChange={(e) => setOmega(+e.target.value)}
            />
          </label>
          <small>
            ΩΛ = {model.lambda.toFixed(3)} · Present age {model.age.toFixed(2)} Gyr
          </small>
          <ExpansionPlot model={model} now={time} />
        </>
      )}
      {page === 2 && (
        <>
          <label>
            Gravity · {gravity.toFixed(2)}×
            <input
              type="range"
              min=".1"
              max="2.5"
              step=".05"
              value={gravity}
              onChange={(e) => pull(+e.target.value)}
            />
          </label>
          <button onClick={() => reset((x) => x + 1)}>Restart collision</button>
        </>
      )}
      <label>
        Speed · {speed.toFixed(1)}×
        <input
          type="range"
          min=".2"
          max="3"
          step=".1"
          value={speed}
          onChange={(e) => rate(+e.target.value)}
        />
      </label>
      <small>
        {page === 2
          ? 'Drag to rotate two interacting disks. Each point feels every other mass.'
          : 'Scroll or swipe vertically to travel. Drag sideways to turn. The stages illustrate cosmic history at changing scales.'}
      </small>
    </>
  )
  return (
    <>
      <canvas
        ref={ref}
        className="math-canvas"
        aria-label="A journey through cosmic history and astronomical scales. Scroll to travel and drag to rotate."
      />
      <div className="math-caption">
        {page !== 2 && (
          <span
            style={{
              display: 'block',
              color: 'white',
              font: '400 clamp(21px,2.8vw,43px)/1.12 Museum,serif',
              textTransform: 'none',
              letterSpacing: '-.03em',
              marginBottom: 6,
            }}
          >
            {entries[i]}
          </span>
        )}
        <span ref={caption}>
          {page === 0
            ? timeLabel(time) + ' · ' + epochs[i][1]
            : page === 1
              ? 'Scale ' + (i + 1) + ' of 7'
              : undefined}
        </span>
      </div>
      <Controls>{controls}</Controls>
      <Guide>
        {selector}
        {page !== 2 && (
          <select
            style={{ marginTop: 12, maxWidth: '100%' }}
            aria-label="Choose scene"
            value={i}
            onChange={(e) => go(page, +e.target.value)}
          >
            {entries.map((title, k) => (
              <option key={title} value={k}>
                {title}
              </option>
            ))}
          </select>
        )}
        <Fact title="Space itself expands" equation={String.raw`H^2=H_0^2(\Omega_m a^{-3}+\Omega_\Lambda)`}>
          The scale factor a measures distances between comoving points. The reference model uses a flat
          universe with matter and a cosmological constant. Change the mix in Explore to see how the age at a
          = 1 changes. Radiation is omitted, so the earliest frames are qualitative.
        </Fact>
        <ExpansionPlot model={model} now={time} />
        <Fact title="A photograph of the young universe">
          In the early plasma, light scattered off free electrons. Around 380,000 years after the Big Bang,
          atoms formed and photons could travel freely. The mottled oval illustrates fluctuations in this
          microwave background with invented, exaggerated colors.
        </Fact>
        <Fact title="From fluctuations to filaments">
          Gravity amplified tiny density differences. Violet filaments stand for invisible matter, and
          luminous points trace the galaxies that formed along them. The cosmic history uses procedural art
          and a nonlinear timeline. The last scene illustrates a possible future if accelerated expansion
          continues.
        </Fact>
        <Fact title="Seven changes of scale">
          Pull back from Earth through our planetary system and galaxy, then past the Local Group, Laniakea
          and the cosmic web. The outer sphere represents the limit of what we can observe. Sizes, orbital
          spacing and the distribution of galaxies are illustrative.
        </Fact>
        <Fact
          title="Gravity in the collision experiment"
          equation={String.raw`\ddot{\mathbf x}_i=G\sum_{j\ne i}\frac{m_j(\mathbf x_j-\mathbf x_i)}{(|\mathbf x_j-\mathbf x_i|^2+\epsilon^2)^{3/2}}`}
        >
          The N-body view integrates mutual gravity between 512 particles in scaled units. A small softening
          length limits close-pair forces. These idealized disks evolve independently of the expansion story,
          without a gas or star formation model.
        </Fact>
        <Source href="https://science.nasa.gov/universe/overview/">NASA · History of the universe</Source>
        <Source href="https://arxiv.org/abs/1807.06209">Planck · Cosmological parameters</Source>
        <Source href="https://science.nasa.gov/svs/journey-through-the-cosmic-web-cosmic-cruising-2/">
          Video · Journey through the cosmic web
        </Source>
        <Source href="https://www.solarsystemscope.com/textures/">Earth textures · Solar System Scope</Source>
        <Source href="https://creativecommons.org/licenses/by/4.0/">Texture license · CC BY 4.0</Source>
      </Guide>
    </>
  )
}
