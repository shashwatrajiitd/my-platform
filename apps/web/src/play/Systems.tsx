import { useState, useEffect, useRef } from 'react'
import { ArrowRight, Database, HardDrive, Wifi, WifiOff } from 'lucide-react'

const initial = { source: 'Chasing light', replica: 'Chasing light', version: 1, synced: 1 }
const key = 'sr:replica:v1'
export function State() {
  const [data, dispatch] = useState(initial),
    [online, connect] = useState(true),
    [ready, load] = useState(false),
    [saved, persist] = useState(true)
  useEffect(() => {
    try {
      const row = localStorage.getItem(key)
      if (row) dispatch(JSON.parse(row))
    } catch {
      persist(false)
    }
    load(true)
  }, [])
  const pending = data.version - data.synced
  useEffect(() => {
    if (!ready) return
    try {
      localStorage.setItem(key, JSON.stringify(data))
    } catch {
      persist(false)
    }
    if (!pending || !online) return
    const job = setTimeout(() => dispatch((d) => ({ ...d, replica: d.source, synced: d.version })), 800)
    return () => clearTimeout(job)
  }, [online, data, pending, ready])
  return (
    <>
      <div className="pg-stage sync">
        <div className="replicas">
          <div>
            <HardDrive />
            <span className="mono">Local / v{data.version}</span>
            <input
              aria-label="Local document"
              maxLength={44}
              value={data.source}
              onChange={(e) => dispatch({ ...data, source: e.target.value, version: data.version + 1 })}
            />
          </div>
          <span className="transfer">{online ? <ArrowRight /> : <WifiOff />}</span>
          <div>
            <Database />
            <span className="mono">Replica / v{data.synced}</span>
            <p>{data.replica}</p>
          </div>
        </div>
        <span className="pg-stat" role="status">
          {saved ? 'Local storage' : 'Memory only'} ·{' '}
          {pending ? pending + ' edits ' + (online ? 'syncing' : 'queued') : 'In sync'}
        </span>
      </div>
      <div className="pg-controls">
        <button aria-pressed={online} onClick={() => connect(!online)}>
          {online ? <Wifi size={16} /> : <WifiOff size={16} />}
          {online ? 'Disconnect' : 'Reconnect'}
        </button>
        <button
          onClick={() =>
            dispatch({
              ...data,
              source: data.source === 'Chasing light' ? 'After dark' : 'Chasing light',
              version: data.version + 1,
            })
          }
        >
          Edit title
        </button>
        <button onClick={() => dispatch(initial)}>Reset</button>
      </div>
    </>
  )
}

const base = [
  [113, 330],
  [228, 22],
  [542, 444],
  [688, 118],
]
export function Pen() {
  const [points, update] = useState(base),
    [color, change] = useState('#adf55a')
  const drag = useRef(-1)
  const d = 'M' + points[0] + ' C' + points.slice(1).join(' ')
  const svg =
    '<svg viewBox="0 0 800 460" xmlns="http://www.w3.org/2000/svg"><path d="' +
    d +
    '" fill="none" stroke="' +
    color +
    '" stroke-width="13" stroke-linecap="round"/></svg>'
  return (
    <>
      <div className="pg-stage vector">
        <svg
          className="pg-canvas"
          viewBox="0 0 800 460"
          onPointerMove={(e) => {
            if (drag.current < 0) return
            const svg = e.currentTarget,
              ctm = svg.getScreenCTM()
            if (!ctm) return
            const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
            const i = drag.current
            update((arr) =>
              arr.map((q, k) =>
                i === k
                  ? [
                      Math.round(Math.min(788, Math.max(12, p.x))),
                      Math.round(Math.min(448, Math.max(12, p.y))),
                    ]
                  : q,
              ),
            )
          }}
          onLostPointerCapture={() => (drag.current = -1)}
        >
          <path d={d} fill="none" stroke={color} strokeWidth={13} strokeLinecap="round" />
          <path
            d={'M' + points[0] + 'L' + points[1] + 'M' + points[2] + 'L' + points[3]}
            stroke="white"
            strokeDasharray="7 6"
            strokeWidth={2}
          />
          {points.map(([x, y], i) => (
            <g
              key={i}
              transform={'translate(' + x + ' ' + y + ')'}
              style={{ cursor: 'move' }}
              onPointerDown={(e) => {
                drag.current = i
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
            >
              <circle r={34} fill="transparent" />
              <circle
                r={13}
                fill={i % 3 ? 'white' : '#171924'}
                stroke={i % 3 ? '#171924' : color}
                strokeWidth={4}
              />
            </g>
          ))}
        </svg>
        <span className="pg-stat">{d}</span>
      </div>
      <div className="pg-controls">
        <label>
          Ink <input type="color" value={color} onChange={(e) => change(e.target.value)} />
        </label>
        <button onClick={() => update(base)}>Reset</button>
        <a
          className="pill"
          href={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)}
          download="curve.svg"
        >
          Save SVG
        </a>
      </div>
    </>
  )
}
