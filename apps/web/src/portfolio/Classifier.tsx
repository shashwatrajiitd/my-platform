import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { dataset, Network } from './network'

export default function Classifier() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const net = useRef(new Network())
  const [kind, setKind] = useState(0)
  const [points, setPoints] = useState(() => dataset(0))
  const [running, setRunning] = useState(false)
  const [epoch, setEpoch] = useState(0)
  const [label, setLabel] = useState(1)

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      net.current.train(points)
      setEpoch(net.current.epoch)
      if (net.current.epoch >= 500) setRunning(false)
    }, 60)
    return () => clearInterval(timer)
  }, [running, points])

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    const size = 100
    const img = ctx.createImageData(size, size)
    for (let i = 0; i < size * size; i++) {
      const p = net.current.predict(((i % size) + 0.5) / 50 - 1, (Math.floor(i / size) + 0.5) / 50 - 1)
      const v = Math.abs(p - 0.5)
      img.data.set([20 + v * (p > 0.5 ? 205 : 60), 20 + v * 42, 26 + v * (p > 0.5 ? 8 : 191), 255], i * 4)
    }
    ctx.putImageData(img, 0, 0)
  }, [epoch])

  function reset(next: number) {
    setKind(next)
    net.current = new Network()
    setPoints(dataset(next))
    setRunning(false)
    setEpoch(0)
  }
  const correct = points.filter((p) => Number(net.current.predict(p.x, p.y) > 0.5) === p.label).length

  return (
    <div className="experiment">
      <div
        className="training"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          setPoints([
            ...points,
            {
              x: ((e.clientX - rect.left) * 2) / rect.width - 1,
              y: ((e.clientY - rect.top) * 2) / rect.height - 1,
              label,
            },
          ])
        }}
      >
        <canvas aria-hidden="true" ref={canvas} width="100" height="100" />
        <svg
          viewBox="0 0 400 400"
          role="img"
          aria-label="Learned decision boundary with orange and violet training points"
        >
          {points.map(({ x, y, label }, i) => (
            <circle
              key={i}
              cx={(x + 1) * 200}
              cy={(y + 1) * 200}
              r={4}
              stroke="white"
              fill={label ? '#ff6a2b' : '#9e95ff'}
            />
          ))}
        </svg>
      </div>
      <div className="lab-copy">
        <p className="mono accent">Live in your browser</p>
        <h3>Train a neural net</h3>
        <p>
          Watch twelve hidden neurons learn to separate two colors. Pick a dataset or tap the plot to add a
          point.
        </p>
        <div className="steps">
          {['Rings', 'XOR', 'Wave'].map((title, i) => (
            <button key={title} onClick={() => reset(i)} aria-pressed={kind === i}>
              {title}
            </button>
          ))}
        </div>
        <div className="point-label">
          Add points
          {['Violet', 'Orange'].map((color, i) => (
            <button key={color} aria-pressed={label === i} onClick={() => setLabel(i)}>
              {color}
            </button>
          ))}
        </div>
        <p className="mono">
          Epoch {epoch} · Training accuracy {Math.round((100 * correct) / points.length)}%
        </p>
        <div className="actions">
          <button className="pill solid" onClick={() => setRunning(!running)} disabled={epoch >= 500}>
            {running ? 'Pause' : epoch >= 500 ? 'Complete' : epoch ? 'Resume' : 'Train model'}
            {running ? <Pause /> : <Play />}
          </button>
          <button className="circle" aria-label="Reset model" onClick={() => reset(kind)}>
            <RotateCcw />
          </button>
        </div>
      </div>
    </div>
  )
}
