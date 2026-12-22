import { useEffect, useState } from 'react'

export const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n))
export function usePlaying() {
  const [playing, set] = useState(false)
  useEffect(() => {
    set(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])
  return [playing, set] as const
}
export function frames(render: (seconds: number, dt: number) => void) {
  let frame = 0,
    elapsed = 0,
    last = performance.now()
  function tick(now: number) {
    const dt = clamp((now - last) / 1000, 0, 0.05)
    if (!document.hidden) {
      elapsed += dt
      render(elapsed, dt)
    }
    last = now
    frame = requestAnimationFrame(tick)
  }
  tick(last)
  return () => cancelAnimationFrame(frame)
}
export function context(canvas: HTMLCanvasElement) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const scale = Math.min(devicePixelRatio, 2)
  if (canvas.width !== Math.round(w * scale) || canvas.height !== Math.round(h * scale)) {
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
  }
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  return { ctx, w, h }
}
export function pointer(e: { clientX: number; clientY: number; currentTarget: Element }) {
  const b = e.currentTarget.getBoundingClientRect()
  return { x: clamp((e.clientX - b.left) / b.width), y: clamp((e.clientY - b.top) / b.height) }
}
