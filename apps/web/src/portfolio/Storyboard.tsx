import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Sparkles } from 'lucide-react'
import { generate, useGemini } from './useGemini'

type Scene = { title: string; visual: string; narration: string }

export default function Storyboard() {
  const available = useGemini()
  const [topic, setTopic] = useState('Visual proof of the Pythagorean theorem')
  const [scenes, setScenes] = useState<Scene[]>([])
  const [index, setIndex] = useState(0)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef<AbortController>()
  const result = useRef<HTMLDivElement>(null)
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (scenes.length) result.current?.scrollIntoView({ block: 'nearest' })
  }, [scenes])
  if (!available) return null
  const scene = scenes[index]
  async function plan() {
    if (busy || !topic.trim()) return
    setBusy(true)
    setStatus('Planning scenes…')
    setScenes([])
    const controller = new AbortController()
    request.current = controller
    const timeout = setTimeout(() => controller.abort(), 18000)
    try {
      const data = await generate({ mode: 'plan', message: topic.trim() }, controller.signal)
      setIndex(0)
      setScenes(data.scenes)
      setStatus(data.scenes.length ? '' : 'Try a math or science topic.')
    } catch (error) {
      setStatus(
        error instanceof Error && error.message === 'quota'
          ? 'Gemini has reached its request limit. Please try again later.'
          : 'Gemini is unavailable. Try again in a moment.',
      )
    } finally {
      clearTimeout(timeout)
      setBusy(false)
    }
  }
  return (
    <details className="storyboard">
      <summary>
        <Sparkles size={17} /> Live demo · Plan a video with Gemini
      </summary>
      <p>Give Gemini a science topic to storyboard. This demo runs the planning step only.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          plan()
        }}
      >
        <input
          aria-label="Science topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          maxLength={120}
          disabled={busy}
        />
        <button className="circle solid" aria-label="Generate storyboard" disabled={busy || !topic.trim()}>
          <ArrowRight />
        </button>
      </form>
      <div role="status" ref={result}>
        {status}
        {scene && (
          <>
            <div className="steps">
              {scenes.map((_, i) => (
                <button key={i} onClick={() => setIndex(i)} aria-pressed={index === i}>
                  Scene {i + 1}
                </button>
              ))}
            </div>
            <div key={index}>
              <strong>{scene.title}</strong>
              <p>{scene.visual}</p>
              <p>“{scene.narration}”</p>
            </div>
          </>
        )}
      </div>
    </details>
  )
}
