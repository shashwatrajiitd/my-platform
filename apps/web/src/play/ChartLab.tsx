import { useState } from 'react'

const modes = ['Sankey', 'Heatmap', 'Treemap', 'Scatter']
const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const outcomes = ['Approved', 'Revised', 'Held']
const sources = [
  {
    name: 'Copy',
    color: '#ff9267',
    counts: [84, 122, 96, 153, 110, 79, 55],
    seconds: [18, 21, 20, 25, 20, 19, 13],
  },
  {
    name: 'Image',
    color: '#b9a0ff',
    counts: [65, 80, 112, 62, 101, 44, 26],
    seconds: [36, 44, 54, 30, 48, 29, 26],
  },
  {
    name: 'Code',
    color: '#63daca',
    counts: [35, 57, 52, 88, 70, 25, 44],
    seconds: [25, 28, 32, 38, 33, 20, 24],
  },
  {
    name: 'Voice',
    color: '#ffcf69',
    counts: [23, 48, 34, 42, 28, 20, 14],
    seconds: [12, 16, 15, 14, 10, 9, 6],
  },
]

// Illustrative observations. Each job has one final disposition.
const rows = sources.map((source, i) => {
  const total = source.counts.reduce((a, b) => a + b, 0)
  const revised = Math.round(total * [0.12, 0.28, 0.17, 0.13][i])
  const held = Math.round(total * [0.05, 0.09, 0.08, 0.17][i])
  return { ...source, total, flows: [total - revised - held, revised, held] }
})
const totals = outcomes.map((_, j) => rows.reduce((sum, r) => sum + r.flows[j], 0))
const grand = totals.reduce((a, b) => a + b, 0)
const peak = Math.max(...rows.flatMap((row) => row.counts))
type Pick = { row: number; day?: number; outcome?: number }
type PlotProps = { selected: Pick; pick: (value: Pick) => void }

function Sankey({ selected, pick }: PlotProps) {
  // Reserve 18 of the 100 vertical units for gaps on each bank.
  const unit = 82 / grand
  const start = (i: number) => rows.slice(0, i).reduce((sum, r) => sum + r.total * unit, 6 * i)
  const end = (j: number) => totals.slice(0, j).reduce((sum, v) => sum + v * unit, 9 * j)
  return (
    <div className="cl-flow">
      <div className="cl-bank">
        {rows.map((r, i) => (
          <button
            key={r.name}
            style={{ top: start(i) + (r.total * unit) / 2 + '%', color: r.color }}
            onClick={() => pick({ row: i })}
            aria-pressed={selected.row === i}
          >
            {r.name}
            <small>{r.total}</small>
          </button>
        ))}
      </div>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-label="Jobs by workflow and outcome"
        role="img"
      >
        {rows.map((r, i) => (
          <g key={r.name}>
            {r.flows.map((v, j) => {
              const y = start(i) + r.flows.slice(0, j).reduce((s, b) => s + b * unit, 0)
              const z = end(j) + rows.slice(0, i).reduce((s, row) => s + row.flows[j] * unit, 0)
              const h = v * unit
              const active = selected.row === i && (selected.outcome === undefined || selected.outcome === j)
              return (
                <path
                  key={j}
                  d={`M1 ${y} C50 ${y} 50 ${z} 99 ${z} V${z + h} C50 ${z + h} 50 ${y + h} 1 ${y + h} Z`}
                  fill={r.color}
                  opacity={active ? 0.88 : 0.23}
                  onClick={() => pick({ row: i, outcome: j })}
                >
                  <title>{`${r.name} → ${outcomes[j]} · ${v}`}</title>
                </path>
              )
            })}
            <rect x="0" y={start(i)} width="1.1" height={r.total * unit} fill={r.color} />
          </g>
        ))}
        {totals.map((v, j) => (
          <rect key={j} x="98.9" y={end(j)} width="1.1" height={v * unit} fill="#efeff7" />
        ))}
      </svg>
      <div className="cl-bank">
        {outcomes.map((o, j) => (
          <button
            key={o}
            style={{ top: end(j) + (totals[j] * unit) / 2 + '%' }}
            onClick={() => pick({ row: selected.row, outcome: j })}
            aria-pressed={selected.outcome === j}
          >
            {o}
            <small>{totals[j]}</small>
          </button>
        ))}
      </div>
    </div>
  )
}

function Heatmap({ selected, pick }: PlotProps) {
  return (
    <div className="cl-heat">
      <div>
        <div />
        {days.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      {rows.map((r, i) => (
        <div key={r.name}>
          <span style={{ color: r.color }}>{r.name}</span>
          {r.counts.map((count, k) => (
            <button
              key={k}
              aria-pressed={selected.row === i && selected.day === k}
              aria-label={r.name + ' ' + days[k] + ' · ' + count + ' jobs'}
              onClick={() => pick({ row: i, day: k })}
              style={{
                background: 'rgba(128, 224, 202,' + (0.08 + (0.92 * count) / peak) + ')',
                color: count > 58 ? '#071917' : 'white',
              }}
            >
              {count}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

function Treemap({ selected, pick }: PlotProps) {
  const first = rows[0].total + rows[1].total
  return (
    <div className="cl-tree" style={{ gridTemplateColumns: first + 'fr ' + (grand - first) + 'fr' }}>
      {[0, 2].map((idx) => (
        <div key={idx} style={{ gridTemplateRows: rows[idx].total + 'fr ' + rows[idx + 1].total + 'fr' }}>
          {[idx, idx + 1].map((i) => (
            <button
              key={i}
              style={{ background: rows[i].color }}
              onClick={() => pick({ row: i })}
              aria-pressed={selected.row === i}
            >
              <span>
                {rows[i].name} · {rows[i].total}
              </span>
              <b>{((rows[i].total * 100) / grand).toFixed(1)}%</b>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

function Scatter({ selected, pick }: PlotProps) {
  return (
    <div className="cl-scatter">
      {[0, 15, 30, 45, 60].map((t) => (
        <span key={t} style={{ bottom: (t / 60) * 100 + '%' }}>
          {t}s
        </span>
      ))}
      {[0, 40, 80, 120, 160].map((t) => (
        <small key={t} style={{ left: (t / 160) * 100 + '%' }}>
          {t}
        </small>
      ))}
      {rows.map((r, i) =>
        r.counts.map((n, k) => (
          <button
            key={i + '-' + k}
            aria-label={r.name + ' ' + days[k] + ' · ' + n + ' jobs · ' + r.seconds[k] + ' seconds'}
            aria-pressed={selected.row === i && selected.day === k}
            style={{
              left: (n / 160) * 100 + '%',
              bottom: (r.seconds[k] / 60) * 100 + '%',
              color: r.color,
              opacity: selected.row === i ? 1 : 0.5,
              zIndex: selected.row === i ? 2 : 1,
            }}
            onClick={() => pick({ row: i, day: k })}
          />
        )),
      )}
    </div>
  )
}

const plots = [Sankey, Heatmap, Treemap, Scatter]
const captions = [
  'Jobs by outcome',
  'Jobs per day',
  'Share of weekly jobs',
  'Time per job (s) vs. daily jobs',
]

export default function ChartLab() {
  const [mode, view] = useState(0)
  const [selected, pick] = useState<Pick>({ row: 0 })
  const Plot = plots[mode]
  const { row, day, outcome } = selected
  const source = rows[row]
  const detail =
    day !== undefined
      ? days[day] + ' · ' + source.counts[day] + ' jobs · ' + source.seconds[day] + 's per job'
      : outcome !== undefined
        ? outcomes[outcome] + ' · ' + source.flows[outcome] + ' of ' + source.total + ' jobs'
        : source.total +
          ' of ' +
          grand +
          ' jobs · ' +
          Math.round((source.flows[0] / source.total) * 100) +
          '% approved'
  return (
    <>
      <div className="pg-stage chart-lab">
        <section className="cl-panel">
          <div className="cl-label mono">AI workflows / Illustrative data</div>
          <h3>{captions[mode]}</h3>
          <div className="cl-plot" key={mode}>
            <Plot selected={selected} pick={pick} />
          </div>
          <div className="cl-legend">
            {rows.map((r, i) => (
              <button
                key={i}
                style={{ color: r.color }}
                aria-pressed={row === i}
                onClick={() => pick({ row: i })}
              >
                {r.name}
              </button>
            ))}
          </div>
          <div className="cl-detail" aria-live="polite">
            {source.name} · {detail}
          </div>
        </section>
      </div>
      <div className="pg-controls cl-controls">
        {modes.map((m, i) => (
          <button
            key={m}
            aria-pressed={mode === i}
            onClick={() => {
              view(i)
              pick({ row })
            }}
          >
            {m}
          </button>
        ))}
      </div>
    </>
  )
}
