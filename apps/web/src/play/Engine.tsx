import { useEffect, useRef, useState } from 'react'
import { context, frames, usePlaying } from './hooks'

export default function Engine() {
  const [n, set] = useState(24),
    [run, toggle] = usePlaying()
  const ref = useRef<HTMLCanvasElement>(null),
    stat = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const c = ref.current!,
      worker = new Worker('/play/particles.js')
    const count = n * 1000
    let buffer = new ArrayBuffer(count * 8),
      busy = false,
      t = 0,
      last = 0,
      samples = 0,
      done = false
    worker.onmessage = (e) => {
      const { ctx, w, h } = context(c),
        r = Math.min(h * 0.46, w * 0.48)
      buffer = e.data.buffer
      const points = new Float32Array(buffer)
      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = ['#67c5ff5c', '#ae61ff6a', '#ff885959', '#65ffe171'][k]
        for (let i = (k * count) / 2; i < ((k + 1) * count) / 2; i += 2)
          ctx.fillRect(w / 2 + r * points[i], h / 2 + r * points[i + 1], 1.5, 1.5)
      }
      samples++
      if (t - last > 0.5 || !run) {
        stat.current!.textContent =
          (run ? Math.round(samples / (t - last)) + ' FPS' : 'Paused') +
          ' · Worker ' +
          e.data.ms.toFixed(2) +
          ' ms · ' +
          n +
          'k points'
        last = t
        samples = 0
      }
      busy = false
      done = true
    }
    const stop = frames((time) => {
      if (busy || (!run && done)) return
      busy = true
      t = time
      worker.postMessage({ buffer, t, count }, [buffer])
    })
    return () => {
      stop()
      worker.terminate()
    }
  }, [n, run])
  return (
    <>
      <div className="pg-stage">
        <canvas ref={ref} className="pg-canvas" />
        <span className="pg-stat" ref={stat}>
          Sampling…
        </span>
      </div>
      <div className="pg-controls">
        <label>
          {n}k points{' '}
          <input type="range" min={2} max={160} value={n} onChange={(e) => set(+e.target.value)} />
        </label>
        <button onClick={() => toggle(!run)}>{run ? 'Pause' : 'Run'}</button>
      </div>
    </>
  )
}
