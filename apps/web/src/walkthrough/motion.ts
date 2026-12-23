// Step response of an underdamped spring. Keep motion separate from the job clock.
export function settle(node: HTMLElement | null, x: number, y: number) {
  if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const frames = Array.from({ length: 37 }, (_, i) => {
    const t = i / 60
    const scale = i === 36 ? 0 : Math.exp(-10 * t) * (Math.cos(17 * t) + (10 / 17) * Math.sin(17 * t))
    return { translate: x * scale + 'px ' + y * scale + 'px' }
  })
  node.animate(frames, { duration: 600, easing: 'linear' })
}
