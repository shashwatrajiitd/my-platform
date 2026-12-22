import { useState, useEffect } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import dynamic from 'next/dynamic'
import { ControlTarget } from './shared'
import { number } from './chapters'

const Flow = dynamic(() => import('./SketchFlow'))
const Solids = dynamic(() => import('./SketchSolids'))
const Plane = dynamic(() => import('./SketchPlane'))
const names = [
  'Hyperbolic geometry',
  'Complex conformal mappings',
  'Minimal surfaces',
  'Knot theory',
  'Spherical harmonics',
  'Penrose tiling',
  'Fluid dynamics',
  'Cellular automata',
  'Differential geometry',
  'Optimal transport',
  'Neural network geometry',
  'Wave interference',
]

export default function Sketchbook({ paused }: { paused: boolean }) {
  const [id, open] = useState(1)
  const [target, place] = useState<HTMLDivElement | null>(null)
  useEffect(() => {
    function sync() {
      const n = Number(location.hash.split('/')[1])
      open(Number.isInteger(n) && n >= 1 && n <= names.length ? n : 1)
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const Sketch = [3, 4, 5, 9].includes(id) ? Solids : [7, 8, 10, 11].includes(id) ? Flow : Plane
  return (
    <div className="mx-art mx-sketch">
      <div className="mx-band">
        <div>
          <p className="math-kicker">Sketchbook / {number(id - 1)} of 12</p>
          <h1>{names[id - 1]}</h1>
        </div>
        <div className="mx-arrows">
          <a
            className="math-icon"
            href={'#sketchbook/' + (id === 1 ? 12 : id - 1)}
            aria-label="Previous sketch"
          >
            <ArrowLeft />
          </a>
          <a className="math-icon" href={'#sketchbook/' + ((id % 12) + 1)} aria-label="Next sketch">
            <ArrowRight />
          </a>
        </div>
      </div>
      <div className="mx-stage">
        <div className="math-view">
          <ControlTarget.Provider value={target}>
            <Sketch key={id} id={id} paused={paused} />
          </ControlTarget.Provider>
        </div>
        <aside className="mx-panel">
          <div className="math-controls">
            <label>
              Choose a study
              <select
                aria-label="Choose a study"
                value={id}
                onChange={(e) => (location.hash = 'sketchbook/' + e.target.value)}
              >
                {names.map((name, j) => (
                  <option key={j} value={j + 1}>
                    {number(j)} · {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="math-controls mx-study" ref={place} />
        </aside>
      </div>
    </div>
  )
}
