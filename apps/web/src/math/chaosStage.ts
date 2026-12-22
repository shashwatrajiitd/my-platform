import * as T from 'three'

export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
export const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export function chapterScene(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) return null
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true })
  const scene = new T.Scene()
  scene.background = new T.Color(0x050609)
  const camera = new T.PerspectiveCamera(38, 1, 0.04, 100)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let width = 0,
    height = 0,
    last = performance.now(),
    raf = 0
  function animate(draw: (dt: number, aspect: number) => void) {
    function frame(now: number) {
      raf = requestAnimationFrame(frame)
      const dt = clamp((now - last) / 1000, 0, 0.054)
      last = now
      if (document.hidden || !canvas.clientHeight || !canvas.clientWidth) return
      if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
        width = canvas.clientWidth
        height = canvas.clientHeight
        renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio, Math.sqrt(1750000 / (width * height))))
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
      }
      draw(dt, camera.aspect)
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(frame)
  }
  function dispose() {
    cancelAnimationFrame(raf)
    canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = canvas.onpointercancel = null
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Line || obj instanceof T.Points) {
        obj.geometry.dispose()
        for (const m of [obj.material].flat()) m.dispose()
      }
    })
    renderer.dispose()
  }
  return { renderer, gl, camera, scene, reduced, animate, dispose }
}
