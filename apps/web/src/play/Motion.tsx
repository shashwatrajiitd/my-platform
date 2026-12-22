import { useEffect, useRef, useState } from 'react'
import { Aperture, AudioLines, Command, Compass, Flower, Orbit as Planet, Sparkles } from 'lucide-react'
import { clamp, frames, pointer, usePlaying } from './hooks'
import topics from './topics.json'

const tau = Math.PI * 2
export function Orbit() {
  const [play, run] = usePlaying(),
    [progress, seek] = useState(0.15),
    [alt, swap] = useState(false)
  useEffect(() => {
    if (play) return frames((_, dt) => seek((x) => (x + dt * 0.1) % 1))
  }, [play])
  return (
    <>
      <div className="pg-stage mark">
        <svg
          viewBox="-260 -225 520 450"
          width="100%"
          height="100%"
          style={{ position: 'absolute' }}
          fill="none"
        >
          <defs>
            <linearGradient id="orbit">
              <stop stopColor="#ff4d10" />
              <stop offset=".56" stopColor="#ffba61" />
              <stop offset="1" stopColor="#fffcd1" />
            </linearGradient>
          </defs>
          {Array.from({ length: 48 }, (_, i) => {
            const t = progress * tau + i * 0.068,
              r = 116 + 66 * Math.sin(t),
              y = alt ? Math.sin(t * 2) * 62 : 0
            return (
              <g key={i} transform={'rotate(' + (i * 3.75 + progress * 360) + ')'}>
                <rect
                  x={-r}
                  y={y - 59}
                  width={2 * r}
                  height="118"
                  rx={alt ? 16 : 59}
                  stroke="url(#orbit)"
                  strokeWidth={i % 6 ? 1.36 : 3.2}
                  transform={'translate(' + 33 * Math.cos(t) + ' 0)'}
                />
              </g>
            )
          })}
        </svg>
        <span className="pg-stat">S/R MOTION &nbsp; / &nbsp; {Math.round(progress * 100)}%</span>
      </div>
      <div className="pg-controls">
        <button onClick={() => run(!play)}>{play ? 'Pause' : 'Play'}</button>
        <input
          aria-label="Timeline"
          type="range"
          value={progress}
          min={0}
          max={1}
          step={0.001}
          onChange={(e) => {
            run(false)
            seek(+e.target.value)
          }}
        />
        <button aria-pressed={alt} onClick={() => swap(!alt)}>
          Fold
        </button>
      </div>
    </>
  )
}

const glyphs = [Aperture, Planet, Compass, Command, Sparkles, Flower, AudioLines]
const labels = ['Focus', 'Orbit', 'Direction', 'Commands', 'Magic', 'Bloom', 'Audio']
export function Dock() {
  const [open, toggle] = useState(false),
    [selected, pick] = useState(2),
    [order, sort] = useState(glyphs.map((_, i) => i))
  const [cursor, move] = useState({ x: 0.5, y: 0.5 }),
    [over, hover] = useState(false),
    [target, lock] = useState(-1)
  const drag = useRef(-1),
    pull = useRef({ x: 0, y: 0 })
  return (
    <>
      <div
        className="pg-stage magnet"
        style={{ backgroundPosition: cursor.x * 100 + '% ' + cursor.y * 100 + '%' }}
        onPointerLeave={() => {
          hover(false)
          lock(-1)
        }}
        onPointerMove={(e) => {
          move(pointer(e))
          hover(true)
          const item = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest<HTMLButtonElement>('[data-dock]')
          const i = item ? Number(item.dataset.dock) : -1
          if (item) {
            const rect = item.getBoundingClientRect()
            pull.current = {
              x: ((e.clientX - rect.left) / rect.width - 0.5) * 0.46,
              y: ((e.clientY - rect.top) / rect.height - 0.5) * 0.46,
            }
          }
          lock(i)
          if (drag.current >= 0 && i >= 0 && drag.current !== i) {
            const next = order.slice()
            next.splice(order.indexOf(i), 0, next.splice(order.indexOf(drag.current), 1)[0])
            sort(next)
          }
        }}
      >
        <div className="dock-light" style={{ left: cursor.x * 100 + '%', top: cursor.y * 100 + '%' }} />
        <span className="dock-word">{labels[target >= 0 ? target : selected]}</span>
        <div className={'magnetic-row' + (open ? ' radial' : '')}>
          {order.map((i, j) => {
            const Icon = glyphs[i],
              a = (tau * j) / 7 - Math.PI * 0.5
            const dx = open ? Math.cos(a) * 2.65 : (j - 3) * 1.17,
              dy = open ? Math.sin(a) * 2.65 : 0
            const amount = target < 0 ? 0 : Math.max(0, 1 - Math.abs(order.indexOf(target) - j) * 0.52)
            return (
              <button
                key={i}
                data-dock={i}
                aria-label={labels[i]}
                aria-pressed={selected === i}
                style={{
                  transform:
                    'translate(' +
                    (dx + (target === i ? pull.current.x : 0)) +
                    'em,' +
                    (dy - amount * 0.21 + (target === i ? pull.current.y : 0)) +
                    'em) scale(' +
                    (1 + amount * 0.36) +
                    ')',
                  zIndex: target === i ? 3 : 1,
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  drag.current = i
                  pick(i)
                }}
                onLostPointerCapture={() => (drag.current = -1)}
                onClick={() => pick(i)}
              >
                <Icon />
              </button>
            )
          })}
        </div>
        {over && (
          <div className="dock-dot" style={{ left: cursor.x * 100 + '%', top: cursor.y * 100 + '%' }} />
        )}
      </div>
      <div className="pg-controls">
        <button aria-pressed={open} onClick={() => toggle(!open)}>
          Radial menu
        </button>
        <button onClick={() => sort(glyphs.map((_, i) => i))}>Reset order</button>
      </div>
    </>
  )
}

const skins = topics[7].techniques
export function Styles() {
  const [skin, set] = useState(7),
    [order, sort] = useState([0, 1, 2, 3])
  const ref = useRef<HTMLDivElement>(null)
  function rearrange(k: number) {
    const nodes = Array.from(ref.current!.children)
    const boxes = nodes.map((n) => n.getBoundingClientRect())
    const next = order.slice()
    next.unshift(...next.splice(k || 3, 1))
    sort(next)
    requestAnimationFrame(() =>
      nodes.forEach((n, i) => {
        const old = boxes[i],
          b = n.getBoundingClientRect()
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
        n.animate(
          [
            {
              transform:
                'translate(' +
                (old.x - b.x) +
                'px,' +
                (old.y - b.y) +
                'px) scale(' +
                old.width / b.width +
                ',' +
                old.height / b.height +
                ')',
            },
            { transform: 'none' },
          ],
          { duration: 600, easing: 'cubic-bezier(.2,.8,.22,1)' },
        )
      }),
    )
  }
  return (
    <>
      <div className={'pg-stage skin skin-' + skin}>
        <div ref={ref} className="skin-grid">
          {[
            <>
              <span>Studio</span>
              <Aperture />
            </>,
            <>
              <span>BPM</span>
              <b>128</b>
            </>,
            <>
              <AudioLines />
              <span>Mix 04</span>
            </>,
            <>
              <span>Volume</span>
              <b>68%</b>
            </>,
          ].map((node, i) => (
            <button
              key={i}
              data-rank={order.indexOf(i)}
              style={{ order: order.indexOf(i) }}
              onClick={() => rearrange(order.indexOf(i))}
            >
              {node}
            </button>
          ))}
        </div>
      </div>
      <div className="pg-controls">
        <select aria-label="Design style" value={skin} onChange={(e) => set(+e.target.value)}>
          {skins.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        <button onClick={() => set((skin + 1) % 20)}>Next style</button>
      </div>
    </>
  )
}

export function Type() {
  const [word, write] = useState('Fluid'),
    [weight, set] = useState(710),
    [dust, toggle] = useState(false)
  const ref = useRef<HTMLCanvasElement>(null),
    cursor = useRef({ x: 0.47, y: 0.48 })
  useEffect(() => {
    const c = ref.current!,
      ctx = c.getContext('2d')!
    c.width = 1200
    c.height = 580
    const buffer = document.createElement('canvas')
    buffer.width = c.width
    buffer.height = c.height
    const ink = buffer.getContext('2d')!
    ink.font = weight + ' 340px Display,sans-serif'
    ink.textAlign = 'center'
    ink.textBaseline = 'middle'
    const gradient = ink.createLinearGradient(0, 148, 1100, 330)
    gradient.addColorStop(0, '#ff592c')
    gradient.addColorStop(0.5, '#ffd67f')
    gradient.addColorStop(1, '#ff69bc')
    ink.fillStyle = gradient
    ink.fillText(word || 'Aa', 600, 300, 1100)
    const pixels = ink.getImageData(0, 0, 1200, 580).data
    const dots = []
    for (let y = 0; y < 580; y += 6)
      for (let x = 0; x < 1200; x += 6) {
        const i = (1200 * y + x) * 4
        if (pixels[i + 3] > 100)
          dots.push({ x, y, color: 'rgb(' + pixels[i] + ',' + pixels[i + 1] + ',' + pixels[i + 2] + ')' })
      }
    const points = dots
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    return frames((time) => {
      const t = reduced ? 0 : time
      const x = cursor.current.x * 1200,
        y = cursor.current.y * 580
      ctx.clearRect(0, 0, 1200, 580)
      if (dust)
        for (const d of points) {
          const dx = d.x - x,
            dy = d.y - y,
            spread = 1.4 * Math.exp(-(dx * dx + dy * dy) / 16000)
          ctx.fillStyle = d.color
          ctx.fillRect(d.x + dx * spread, d.y + dy * spread + 3 * Math.sin(d.x * 0.035 + t * 2), 4.6, 4.6)
        }
      else
        for (let i = 0; i < 1200; i += 2) {
          const bend = (y - 340) * 0.44 * Math.exp(-((i - x) ** 2) / 31000) + 31 * Math.sin(i * 0.009 - t * 2)
          ctx.drawImage(buffer, i, 0, 2, 580, i, bend, 2, 580)
        }
    })
  }, [word, weight, dust])
  return (
    <>
      <div className="pg-stage">
        <canvas
          ref={ref}
          style={{
            width: '100%',
            height: '100%',
            position: 'absolute',
            objectFit: 'contain',
            touchAction: 'none',
          }}
          onPointerMove={(e) => {
            const p = pointer(e),
              b = e.currentTarget.getBoundingClientRect(),
              scale = Math.min(b.width / 1200, b.height / 580)
            cursor.current = {
              x: clamp(0.5 + ((p.x - 0.5) * b.width) / (1200 * scale)),
              y: clamp(0.5 + ((p.y - 0.5) * b.height) / (580 * scale)),
            }
          }}
        />
      </div>
      <div className="pg-controls">
        <input
          type="text"
          aria-label="Text"
          value={word}
          maxLength={14}
          onChange={(e) => write(e.target.value)}
        />
        <label>
          Weight{' '}
          <input type="range" min={100} max={900} value={weight} onChange={(e) => set(+e.target.value)} />
        </label>
        <button aria-pressed={dust} onClick={() => toggle(!dust)}>
          Particles
        </button>
      </div>
    </>
  )
}

export function Prism() {
  const [point, move] = useState({ x: 0.58, y: 0.41 }),
    [power, set] = useState(57),
    [blur, focus] = useState(1)
  const scale = 1 + power * 0.008
  return (
    <>
      <div
        className="pg-stage print"
        onPointerMove={(e) => move(pointer(e))}
        onPointerDown={(e) => move(pointer(e))}
      >
        <div className="press">Optics</div>
        <div className="prism" style={{ left: point.x * 100 + '%', top: point.y * 100 + '%' }}>
          <div
            className="press"
            style={{
              left: -point.x * 100 + 'cqw',
              top: -point.y * 100 + 'cqh',
              transformOrigin: point.x * 100 + '% ' + point.y * 100 + '%',
              transform: 'scale(' + scale + ')',
              filter: 'blur(' + blur + 'px) saturate(1.25)',
            }}
          >
            Optics
          </div>
        </div>
      </div>
      <div className="pg-controls">
        <label>
          Refraction <input type="range" value={power} onChange={(e) => set(+e.target.value)} />
        </label>
        <label>
          Blur <input type="range" value={blur} min={0} max={18} onChange={(e) => focus(+e.target.value)} />
        </label>
      </div>
    </>
  )
}
