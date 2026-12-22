import { useEffect, useRef, useState } from 'react'
import { clamp, context } from './hooks'

type Point = { x: number; y: number }
type Stroke = { id: string; points: Point[]; color: string }
type Event = { from: string; cursor?: Point; stroke?: Stroke; remove?: string }
const key = 'sr:board:'
export default function Board() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [pan, mode] = useState(false),
    [scale, zoom] = useState(1),
    [color, ink] = useState('#fe7851')
  const [error, warn] = useState('')
  const v = useRef({ pan, scale, color })
  v.current = { pan, scale, color }
  const controls = useRef({ undo: () => {}, center: () => {}, render: () => {} })
  useEffect(() => {
    controls.current.render()
  }, [scale])
  useEffect(() => {
    const c = canvas.current!,
      id = crypto.randomUUID()
    const bus = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(key) : null
    const strokes = new Map<string, Stroke>(),
      cursors = new Map<string, Point & { seen: number }>()
    const removed = new Set<string>()
    const history: string[] = []
    let offset = { x: 0, y: 0 },
      stroke: Stroke | undefined,
      last: Point | undefined
    function render() {
      const { ctx, w, h } = context(c)
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.scale(v.current.scale, v.current.scale)
      ctx.translate(offset.x, offset.y)
      ctx.lineJoin = ctx.lineCap = 'round'
      // A permanent, shared origin marker.
      for (let j = 0; j < 15; j++) {
        ctx.beginPath()
        ctx.ellipse(0, 0, 126 - j * 4, 45 + j, (Math.PI * j) / 15, 0, 2 * Math.PI)
        ctx.strokeStyle = j % 2 ? '#f67338a6' : '#896cffa8'
        ctx.lineWidth = 2
        ctx.stroke()
      }
      function draw(s: Stroke) {
        ctx.lineWidth = 4
        ctx.strokeStyle = s.color
        ctx.beginPath()
        ctx.moveTo(s.points[0].x - 0.1, s.points[0].y)
        for (const p of s.points) ctx.lineTo(p.x, p.y)
        ctx.stroke()
      }
      strokes.forEach(draw)
      if (stroke) draw(stroke)
      cursors.forEach(({ x, y }) => {
        ctx.fillStyle = '#65ffa8'
        ctx.beginPath()
        ctx.arc(x, y, 5, 0, Math.PI * 2)
        ctx.fill()
        ctx.font = '13px Plex'
        ctx.fillText('Other tab', x + 10, y)
      })
      ctx.restore()
    }
    function send(msg: Omit<Event, 'from'>) {
      bus?.postMessage({ ...msg, from: id })
    }
    function apply({ from, cursor, stroke, remove }: Event) {
      if (cursor) cursors.set(from, { ...cursor, seen: Date.now() })
      if (stroke && !removed.has(stroke.id)) strokes.set(stroke.id, stroke)
      if (remove) {
        removed.add(remove)
        strokes.delete(remove)
      }
      render()
    }
    function commit(msg: Event) {
      apply(msg)
      send(msg)
      try {
        localStorage.setItem(key + crypto.randomUUID(), JSON.stringify(msg))
      } catch {
        warn('Session only')
      }
    }
    try {
      for (const k of Object.keys(localStorage).filter((k) => k.startsWith(key))) {
        const event: Event = JSON.parse(localStorage.getItem(k)!)
        if (event.remove) removed.add(event.remove)
        if (event.stroke) strokes.set(event.stroke.id, event.stroke)
      }
      removed.forEach((id) => strokes.delete(id))
    } catch {
      warn('Session only')
    }
    if (bus) bus.onmessage = (e) => apply(e.data)
    else warn('Sharing unavailable')
    const timer = setInterval(() => {
      cursors.forEach(({ seen }, k) => {
        if (Date.now() - seen > 2200) {
          cursors.delete(k)
          render()
        }
      })
    }, 500)
    const observer = new ResizeObserver(render)
    observer.observe(c)
    function point(e: PointerEvent) {
      const b = c.getBoundingClientRect()
      return {
        x: (e.clientX - b.x - b.width / 2) / v.current.scale - offset.x,
        y: (e.clientY - b.y - b.height / 2) / v.current.scale - offset.y,
      }
    }
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId)
      last = point(e)
      if (!v.current.pan) stroke = { id: crypto.randomUUID(), points: [last], color: v.current.color }
    }
    c.onpointermove = (e) => {
      const p = point(e)
      send({ cursor: p })
      if (!last) return
      if (stroke) stroke.points.push(p)
      else {
        offset.x += p.x - last.x
        offset.y += p.y - last.y
      }
      render()
    }
    c.onlostpointercapture = () => {
      last = undefined
      if (stroke) {
        history.push(stroke.id)
        const finished = stroke
        stroke = undefined
        commit({ from: id, stroke: finished })
      }
    }
    c.onwheel = (e) => {
      e.preventDefault()
      zoom((scale) => clamp(scale * Math.exp(-e.deltaY * 0.002), 0.15, 5))
    }
    controls.current = {
      undo() {
        const remove = history.pop()
        if (remove) commit({ from: id, remove })
      },
      center() {
        offset = { x: 0, y: 0 }
        zoom(1)
        render()
      },
      render,
    }
    return () => {
      observer.disconnect()
      clearInterval(timer)
      bus?.close()
    }
  }, [])
  return (
    <>
      <div className="pg-stage board">
        <canvas className="pg-canvas" style={{ cursor: pan ? 'grab' : 'crosshair' }} ref={canvas} />
        <span className="pg-stat">
          {Math.round(scale * 100)}% · {error || 'Shared across tabs'}
        </span>
      </div>
      <div className="pg-controls">
        <button aria-pressed={!pan} onClick={() => mode(false)}>
          Draw
        </button>
        <button aria-pressed={pan} onClick={() => mode(true)}>
          Pan
        </button>
        <input type="color" aria-label="Ink" value={color} onChange={(e) => ink(e.target.value)} />
        <input
          type="range"
          aria-label="Zoom"
          step=".05"
          min=".15"
          max="5"
          value={scale}
          onChange={(e) => zoom(+e.target.value)}
        />
        <button onClick={() => controls.current.undo()}>Undo</button>
        <button onClick={() => controls.current.center()}>Center</button>
        <a className="pill" href="/playground#board" target="_blank" rel="noreferrer">
          New tab ↗
        </a>
      </div>
    </>
  )
}
