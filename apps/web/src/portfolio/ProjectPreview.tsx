import { useId, useRef, useEffect } from 'react'
type Shot = { step?: number; active?: boolean }
const gold = '#ffb670'
const tau = Math.PI * 2

function orbit(r: number, a: number) {
  return (
    'translate(' +
    (r * Math.cos(a)).toFixed(3) +
    ' ' +
    (r * 0.47 * Math.sin(a)).toFixed(3) +
    ') rotate(' +
    ((Math.atan2(0.47 * Math.sin(a), Math.cos(a)) * 360) / tau).toFixed(3) +
    ')'
  )
}
function Film({ step, active }: Shot) {
  const id = useId().replace(/:/g, '')
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const view = svg.current!,
      motion = matchMedia('(prefers-reduced-motion: reduce)')
    const planets = view.querySelectorAll<SVGGElement>('.planet')
    let start = 0,
      last = 0,
      id = 0
    const draw = (now: number) => {
      if (now - last > 36) {
        last = now
        planets.forEach((planet) => {
          const r = Number(planet.dataset.radius)
          const a = Number(planet.dataset.angle) + (now - start) * 0.00062 * (48 / r) ** 1.5
          planet.setAttribute('transform', orbit(r, a))
        })
      }
      id = requestAnimationFrame(draw)
    }
    let inView = false
    function sync() {
      cancelAnimationFrame(id)
      if (inView && !motion.matches) {
        start = performance.now()
        id = requestAnimationFrame(draw)
      }
    }
    const observer = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting
      sync()
    })
    motion.addEventListener('change', sync)
    observer.observe(view)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', sync)
      cancelAnimationFrame(id)
    }
  }, [])
  const frame = step === 1 || step === 2
  const clipped = step === 1 || (step === 2 && !active)
  const radii = [48, 74, 100, 133, 170, 211, 253, 297]
  return (
    <svg ref={svg} viewBox="0 0 720 494" className="sample-film">
      <defs>
        <radialGradient id={id + 'flare'}>
          <stop stopColor="#ffdf92" />
          <stop offset=".2" stopColor="#ff8d2f" stopOpacity=".42" />
          <stop offset="1" stopColor="#ef4a12" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + 'star'} cx=".4" cy=".4" r=".64">
          <stop stopColor="#fffff3" />
          <stop offset=".74" stopColor="#ffdf97" />
          <stop offset="1" stopColor="#ff8018" />
        </radialGradient>
        <linearGradient id={id + 'night'}>
          <stop stopColor="#030918" stopOpacity="0" />
          <stop offset=".45" stopColor="#08091a" stopOpacity=".1" />
          <stop offset=".72" stopColor="#030414" stopOpacity=".84" />
          <stop offset="1" stopColor="#141125" />
        </linearGradient>
        <clipPath id={id + 'shot'}>
          <rect x="34" y="74" width="652" height="342" />
        </clipPath>
      </defs>
      <g fill="#dcdfff">
        {Array.from({ length: 420 }, (_, i) => (
          <circle
            key={i}
            cx={(360 + 355 * Math.sin(i * 12.03)).toFixed(3)}
            cy={490 * ((i * 0.61232) % 1)}
            r={0.35 + (i % 11) * 0.07}
            opacity={0.12 + (i % 7) * 0.064}
          />
        ))}
      </g>
      <g clipPath={frame ? 'url(#' + id + 'shot)' : undefined}>
        <g transform="translate(356 247) rotate(-21)">
          <g
            className="crop-orbit"
            style={{ transform: 'scale(' + (clipped ? 1.44 : frame ? 0.93 : 1.17) + ')' }}
          >
            {radii.map((r, i) => {
              const a = [3, 4.9, 2.36, 5.73, 0.13, 3.08, 1.02, 4.7][i],
                s = [4, 6, 8, 6, 17, 13, 10, 9][i],
                color = [
                  '#f1ded2',
                  '#e4ad84',
                  '#6abcff',
                  '#d76946',
                  '#dc9864',
                  '#e2c292',
                  '#afd5cc',
                  '#477abf',
                ][i]
              return (
                <g key={i}>
                  <ellipse
                    rx={r}
                    ry={r * 0.47}
                    stroke={i === 4 ? gold : '#abbde2'}
                    strokeOpacity={i === 4 ? 0.83 : 0.53}
                    strokeWidth=".94"
                    fill="none"
                  />
                  <g className="planet" data-radius={r} data-angle={a} transform={orbit(r, a)}>
                    {i === 5 && (
                      <ellipse rx={s * 1.85} ry={s * 0.6} stroke="#b5a480" strokeWidth="3" fill="none" />
                    )}
                    <circle r={s} fill={color} />
                    <circle r={s} fill={'url(#' + id + 'night)'} />
                  </g>
                </g>
              )
            })}
            <circle r="160" fill={'url(#' + id + 'flare)'} />
            <circle r="26" fill={'url(#' + id + 'star)'} />
          </g>
        </g>
      </g>
      {frame ? (
        <rect
          x="34"
          y="74"
          width="652"
          height="342"
          stroke={active && clipped ? '#ff8052' : '#e5eaff'}
          strokeDasharray="7 6"
          fill="none"
        />
      ) : (
        <g transform="translate(122 109)">
          <text className="sample-formula" textAnchor="middle" fill={gold}>
            T² ∝ a³
          </text>
        </g>
      )}
      <g className="sample-label">
        <text x={34} y={42} fill="#ede3d4">
          ORBITAL MOTION
        </text>
        <text x={684} y={42} textAnchor="end" fill={gold}>
          {frame ? 'FRAME 042' : 'KEPLER  /  III'}
        </text>
      </g>
      {step === 0 && active ? (
        <g className="sample-label" fill={gold}>
          {['01   Orbit', '02   Axis', '03   Revolution'].map((l, j) => (
            <text x={46 + j * 230} y="458" key={l}>
              {l}
            </text>
          ))}
        </g>
      ) : (
        <g>
          {Array.from({ length: 72 }, (_, i) => (
            <path
              key={i}
              stroke={i < 27 ? gold : '#ffffff55'}
              strokeWidth="3"
              d={
                'M' +
                (36 + i * 9.1) +
                ' 459v-' +
                (6 + Math.abs(Math.cos(i * 0.4) * Math.sin(i * 2.79) * 21)).toFixed(3)
              }
            />
          ))}
          <path stroke={gold} strokeWidth="2" d="M282 427v44" />
        </g>
      )}
    </svg>
  )
}

function Evidence({ step, active }: Shot) {
  const candidate = step === 0 && active
  const code = step === 2
  const found = step === undefined || (step === 1 && active) || code
  return (
    <svg viewBox="0 0 720 494" className="sample-paper">
      <g className="sheet" transform="translate(85 75) rotate(-7 268 215)">
        <rect width="554" height="390" fill="#c9bdab" />
      </g>
      <g className="sheet" transform="translate(90 69) rotate(4 268 215)">
        <rect width="553" height="380" fill="#e8deca" />
      </g>
      <g transform="translate(68 49)" className="sheet">
        <rect width="584" height="395" fill="#fff9ec" />
        <g fill="#282520">
          <text x={37} y={50} className="sample-label">
            {code ? 'PYTHON   /   TIME CONVERSION' : candidate ? 'RETRIEVED PASSAGES' : 'WORK EXPERIENCE'}
          </text>
          <text x={548} y={50} className="sample-label" textAnchor="end">
            {code ? '[03]' : '[02]'}
          </text>
          <path d="M37 74H547M37 318H547" stroke="#716657" />
          {candidate ? (
            <g>
              {[
                'Purplle   /   Creative automation',
                'Samsung   /   Ad forecasting',
                'Turgon   /   Agent testing',
              ].map((t, j) => (
                <text x="38" y={133 + j * 72} style={{ fontSize: 27 }} key={t}>
                  {t}
                </text>
              ))}
            </g>
          ) : code ? (
            <g fontFamily="Plex, monospace" fontSize="24">
              <text x="38" y="135">
                latency_ms = 80
              </text>
              <text x="38" y="185">
                print(latency_ms / 1000)
              </text>
              {active && (
                <text x="38" y="267" fill="#086050">
                  0.08 seconds
                </text>
              )}
            </g>
          ) : (
            <g>
              <text x="36" y="144" className="sample-heading">
                Samsung R&amp;D
              </text>
              <text x="38" y="181" className="sample-label" fill="#685f52">
                MAY — JUL 2024
              </text>
              {found && <rect x="35" y="256" width="302" height="34" fill="#ffda6b" className="swipe" />}
              <g fontSize={25}>
                <text x="37" y={238}>
                  Streaming ad revenue forecasts with
                </text>
                <text x="37" y={282}>
                  80 ms detection latency.
                </text>
              </g>
            </g>
          )}
          <text x="37" y="363" className="sample-label">
            {code ? 'OUTPUT' : candidate ? '03 CANDIDATES' : 'SOURCE   /   RÉSUMÉ'}
          </text>
          <text x="546" y="363" fontSize="18" textAnchor="end">
            {code
              ? active
                ? 'Completed'
                : 'Ready'
              : candidate
                ? 'Search results'
                : found
                  ? 'Cited in answer'
                  : 'Candidate'}
          </text>
        </g>
      </g>
    </svg>
  )
}

function Mapping({ step, active }: Shot) {
  const id = useId().replace(/:/g, '')
  const show = step === undefined || step === 2 || (step === 1 && active)
  const ink = '#a4f8d9'
  return (
    <svg viewBox="0 0 720 494" className="sample-schema" fill="#d9f3ee">
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width={20} height={20}>
          <circle cx="1" cy="1" r="1" fill="#8cdac9" opacity=".25" />
        </pattern>
      </defs>
      <rect width="720" height="494" fill={'url(#' + id + ')'} />
      <text x="46" y="63" className="sample-label">
        SOURCE
      </text>
      <text x="674" y="63" className="sample-label" textAnchor="end">
        DESTINATION
      </text>
      {[
        [0, 1],
        [2, 2],
        [1, 0],
      ].map(([i, j]) => {
        const y = 143 + i * 99,
          v = 143 + j * 99,
          key = i === 1
        const d = 'M238 ' + y + ' C367 ' + y + ' 347 ' + v + ' 482 ' + v
        return (
          <g key={i}>
            {show && (
              <g>
                <path d={d} fill="none" stroke="#071e1e" strokeWidth="14" />
                <path
                  d={d}
                  className={key ? 'wire' : ''}
                  fill="none"
                  stroke={key ? ink : '#588c82'}
                  strokeWidth={key ? 3.5 : 2}
                />
              </g>
            )}
            {(
              [
                [46, y, ['name', 'customer_id', 'email'][i]],
                [482, v, ['account_id', 'full_name', 'contact'][j]],
              ] as const
            ).map(([x, z, l], k) => (
              <g key={l}>
                <rect
                  x={x}
                  y={z - 31}
                  width="192"
                  height="62"
                  rx="6"
                  fill={key && show ? '#14433a' : '#0d2726'}
                  stroke={key && show ? ink : '#48776e'}
                />
                <text
                  fontFamily="Plex, monospace"
                  fontSize="21"
                  x={x + 96}
                  y={z + 7}
                  textAnchor="middle"
                  fill={key && show ? ink : '#d8e3df'}
                >
                  {l}
                </text>
                <circle cx={k ? x : x + 192} cy={z} r="5" fill={key && show ? ink : '#84a7a1'} />
              </g>
            ))}
          </g>
        )
      })}
      <path stroke="#3d6961" d="M46 413H674" />
      <g fontSize="19" fontFamily="Plex, monospace">
        <text x="46" y="457" fill={ink}>
          {step === 2 && active
            ? '2 ready    1 missing ID'
            : show
              ? 'customer_id → account_id'
              : step === 0 && active
                ? '3 columns detected'
                : 'Customer records'}
        </text>
        <text x="674" y="457" textAnchor="end" fill="#9ab9ae">
          {step === 2 && active ? '0 written' : 'Dry run'}
        </text>
      </g>
    </svg>
  )
}

export default function ProjectPreview({ index, ...shot }: Shot & { index: number }) {
  const Visual = [Film, Evidence, Mapping][index]
  return (
    <span className={'work-preview project-' + index} aria-hidden="true">
      <Visual {...shot} />
    </span>
  )
}
