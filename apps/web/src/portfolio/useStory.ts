import { useCallback, useEffect, useRef, useState } from 'react'

export type Motion = 'waiting' | 'animate' | 'still'

export function useStory(scenes: readonly { duration: number }[]) {
  const root = useRef<HTMLDivElement>(null)
  const scrub = useRef(0)
  const [current, setCurrent] = useState(0)
  const [motion, setMotion] = useState<Motion>('waiting')
  const [playing, setPlaying] = useState(false)
  const [take, setTake] = useState(0)
  const navigate = useRef<(index: number) => void>(() => {})
  const jump = useCallback((index: number) => {
    setPlaying(false)
    navigate.current(index)
  }, [])

  const playAll = () => {
    if (!playing) {
      navigate.current(0)
      setTake((n) => n + 1)
    }
    setPlaying(!playing)
  }

  // Only the explicit Play all control moves the page on a timer. Scrolling
  // or navigating manually immediately hands the story back to the reader.
  useEffect(() => {
    if (!playing) return
    if (current === scenes.length - 1 || motion !== 'animate') {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => navigate.current(current + 1), scenes[current].duration + 1800)
    const stop = () => setPlaying(false)
    const key = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Escape', 'Tab'].includes(event.key))
        stop()
    }
    const pointer = (event: PointerEvent) => {
      if (!(event.target instanceof Element && event.target.closest('.test-play'))) stop()
    }
    window.addEventListener('pointerdown', pointer)
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchmove', stop, { passive: true })
    window.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', stop)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', pointer)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchmove', stop)
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', stop)
    }
  }, [current, playing, scenes, motion])

  useEffect(() => {
    const story = root.current
    const stage = story?.querySelector<HTMLElement>('.stage')
    const visual = story?.querySelector<HTMLElement>('.test-visual')
    if (!story || !stage || !visual) return

    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const count = scenes.length
    let frame = 0
    let scene = 0
    let progress = -1
    let visible = false
    const syncMotion = () => setMotion(reduced.matches ? 'still' : visible ? 'animate' : 'waiting')

    const show = (value: number) => {
      if (progress === value) return
      progress = value
      story.style.setProperty('--story-progress', String(value))
      const next = Math.min(count - 1, Math.floor(value * count))
      // The first tenth is a landing zone for button navigation.
      // Fast wheel or touch travel can advance a shot ahead of its clock.
      scrub.current = Math.max(0, Math.min(1, (value * count - next - 0.1) / 0.8))
      if (next !== scene) {
        scene = next
        setCurrent(next)
      }
    }

    const measure = () => {
      const height = stage.getBoundingClientRect().height
      const viewport = window.visualViewport
      const available = viewport?.scale === 1 ? viewport.height : window.innerHeight
      const unpinned = reduced.matches || innerHeight <= 600 || height > available + 5
      story.toggleAttribute('data-story-manual', unpinned)
      if (unpinned) return null
      // Match the sticky travel even when mobile browser chrome changes height.
      const bounds = story.getBoundingClientRect()
      const travel = bounds.height - height
      return travel > 0 ? { top: bounds.top, travel } : null
    }

    const update = () => {
      frame = 0
      const range = measure()
      show(range ? Math.max(0, Math.min(1, -range.top / range.travel)) : (scene + 0.08) / count)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    navigate.current = (index) => {
      const target = Math.max(0, Math.min(count - 1, index))
      const range = measure()
      const fraction = target === 0 ? 0 : (target + 0.08) / count
      if (!range) return show(fraction)
      const top = window.scrollY + range.top + range.travel * fraction
      // The stage is pinned, so sync the scroll position and shot together.
      // CSS eases the glass and copy without a pending native scroll that
      // might swallow the next click, or replay every chapter in reverse.
      window.scrollTo({ top, behavior: 'instant' })
      show(fraction)
    }

    const view = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.55) visible = true
        else if (!entry.isIntersecting) visible = false
        syncMotion()
      },
      { threshold: [0, 0.55] },
    )
    view.observe(visual)
    const resize = new ResizeObserver(schedule)
    resize.observe(story)
    resize.observe(stage)
    reduced.addEventListener('change', schedule)
    reduced.addEventListener('change', syncMotion)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.visualViewport?.addEventListener('resize', schedule)
    syncMotion()
    update()
    return () => {
      cancelAnimationFrame(frame)
      view.disconnect()
      resize.disconnect()
      reduced.removeEventListener('change', schedule)
      reduced.removeEventListener('change', syncMotion)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('resize', schedule)
      navigate.current = () => {}
    }
  }, [scenes])

  return { root, current, jump, motion, playing, playAll, take, scrub }
}
