import { useState } from 'react'
import { ArrowUpRight, RotateCcw } from 'lucide-react'

const nodes: [string, number, number, string, string?][] = [
  [
    'Agents',
    49,
    48,
    'I build agents that call tools, inspect their output and resume from checkpoints. This connects my work at Turgon with my experiments in animation.',
  ],
  [
    'Turgon AI',
    30,
    23,
    'I work on agent infrastructure, evaluations and enterprise deployments at Turgon AI.',
  ],
  [
    'MCP',
    66,
    20,
    'The Model Context Protocol gives AI agents access to tools, from browser controls to data mapping.',
  ],
  [
    'Migration',
    85,
    36,
    'I’m turning the field mapping and reconciliation patterns from client engagements into MCP tools.',
    '2',
  ],
  [
    'Evals',
    14,
    44,
    'I pair agents that act with models that check the evidence. My test system combines API checks, browser automation and model review.',
  ],
  ['Manim', 16, 71, 'The Science Communicator workers use Manim to animate mathematical ideas.', '0'],
  [
    'Gemini',
    37,
    84,
    'Gemini plans animations, reviews the rendered video and powers creative generation.',
    '0',
  ],
  [
    'Purplle',
    59,
    75,
    'At Purplle, I combined Gemini generation with a deterministic renderer for brand-safe advertising.',
  ],
  [
    'Retrieval',
    83,
    64,
    'I use vector search to find evidence for generated answers and execution plans for design files.',
    '1',
  ],
  ['Qdrant', 80, 88, 'Qdrant served execution plans for Purplle’s creative platform in under 100 ms.'],
]
const edges = [
  [0, 1],
  [0, 2],
  [0, 4],
  [0, 5],
  [0, 6],
  [0, 7],
  [0, 8],
  [1, 2],
  [1, 4],
  [2, 3],
  [2, 4],
  [4, 5],
  [5, 6],
  [6, 7],
  [6, 8],
  [7, 9],
  [7, 8],
  [8, 9],
]

export default function Graph({ open }: { open: (i: number) => void }) {
  const [active, setActive] = useState(0)
  const [positions, move] = useState(nodes.map(([, x, y]) => [x, y]))
  const [name, , , text, project] = nodes[active]
  return (
    <div className="experiment">
      <div className="graph">
        <svg width="100%" height="100%" aria-hidden="true">
          {edges.map(([a, b]) => (
            <line
              key={a + '-' + b}
              x1={positions[a][0] + '%'}
              y1={positions[a][1] + '%'}
              x2={positions[b][0] + '%'}
              y2={positions[b][1] + '%'}
              className={a === active || b === active ? 'lit' : ''}
            />
          ))}
        </svg>
        {nodes.map(([label], i) => (
          <button
            key={label}
            aria-pressed={active === i}
            style={{ left: positions[i][0] + '%', top: positions[i][1] + '%' }}
            onClick={() => setActive(i)}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              setActive(i)
            }}
            onPointerMove={(e) => {
              if (!e.buttons || !e.currentTarget.hasPointerCapture(e.pointerId)) return
              const rect = e.currentTarget.parentElement!.getBoundingClientRect()
              const x = ((e.clientX - rect.left) / rect.width) * 100
              const y = ((e.clientY - rect.top) / rect.height) * 100
              move(
                positions.map((p, j) =>
                  j === i ? [Math.min(86, Math.max(14, x)), Math.min(93, Math.max(7, y))] : p,
                ),
              )
            }}
          >
            {label}
          </button>
        ))}
        <button
          className="reset circle"
          aria-label="Reset graph"
          onClick={() => move(nodes.map(([, x, y]) => [x, y]))}
        >
          <RotateCcw />
        </button>
      </div>
      <div className="lab-copy">
        <p className="mono accent">Select or drag a node</p>
        <div key={active} aria-live="polite">
          <h3>{name}</h3>
          <p>{text}</p>
          {project && (
            <button className="text-link" onClick={() => open(Number(project))}>
              View project <ArrowUpRight size={18} />
            </button>
          )}
          <div className="connections">
            {edges
              .filter((pair) => pair.includes(active))
              .map(([a, b]) => {
                const i = a === active ? b : a
                return (
                  <button key={i} onClick={() => setActive(i)}>
                    {nodes[i][0]}
                  </button>
                )
              })}
          </div>
        </div>
      </div>
    </div>
  )
}
