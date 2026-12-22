import { useCallback, useEffect, useRef, useState } from 'react'

type Scene = 0 | 1 | 2

export function useStory() {
  const root = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState<Scene>(0)
  const navigate = useRef<(index: number) => void>(() => {})
  const jump = useCallback((index: number) => navigate.current(index), [])

  useEffect(() => {
    const story = root.current
    const stage = story?.querySelector<HTMLElement>('.stage')
    if (!story || !stage) return

    const manual = matchMedia('(prefers-reduced-motion: reduce), (max-height: 600px)')
    let frame = 0
    let scene: Scene = 0
    let progress = -1

    const show = (value: number) => {
      if (progress === value) return
      progress = value
      story.style.setProperty('--story-progress', String(value))
      const next = value < 0.25 ? 0 : value < 0.7 ? 1 : 2
      if (next !== scene) {
        scene = next
        setCurrent(next)
      }
    }

    const measure = () => {
      const height = stage.getBoundingClientRect().height
      const viewport = window.visualViewport
      const available = viewport?.scale === 1 ? viewport.height : window.innerHeight
      const fixed = manual.matches || height > available + 5
      story.toggleAttribute('data-story-manual', fixed)
      if (fixed) return null
      // Match the sticky travel even when mobile browser chrome changes height.
      const bounds = story.getBoundingClientRect()
      const travel = bounds.height - height
      return travel > 0 ? { top: bounds.top, travel } : null
    }

    const update = () => {
      frame = 0
      const range = measure()
      show(range ? Math.max(0, Math.min(1, -range.top / range.travel)) : scene / 2)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    navigate.current = (index) => {
      const target = Math.max(0, Math.min(2, Math.round(index)))
      const range = measure()
      if (!range) return show(target / 2)
      // Leave room to linger on the last scene before the stage unpins.
      const top = window.scrollY + range.top + range.travel * [0, 0.56, 0.9][target]
      window.scrollTo({ top, behavior: 'smooth' })
    }

    const resize = new ResizeObserver(schedule)
    resize.observe(story)
    resize.observe(stage)
    manual.addEventListener('change', schedule)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.visualViewport?.addEventListener('resize', schedule)
    update()
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      manual.removeEventListener('change', schedule)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('resize', schedule)
      navigate.current = () => {}
    }
  }, [])

  return { root, current, jump }
}
