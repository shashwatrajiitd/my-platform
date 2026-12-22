import { useEffect, useRef, useState } from 'react'
import { generate, useGemini } from '@/portfolio/useGemini'

const sample = [
  {
    title: 'A single pulse',
    visual: 'A ring expands from the first drop.',
    narration: 'A disturbance sends a wave across the water.',
  },
  {
    title: 'Two sources',
    visual: 'Two families of rings overlap.',
    narration: 'When two crests meet, the water rises higher.',
  },
  {
    title: 'A quiet line',
    visual: 'Highlight a crest meeting a trough.',
    narration: 'Opposite displacements cancel each other.',
  },
]
export default function Director() {
  const gemini = useGemini(),
    abort = useRef<AbortController>()
  const [topic, write] = useState('Wave interference'),
    [scenes, edit] = useState(sample),
    [i, choose] = useState(0)
  const [playing, play] = useState(false),
    [busy, work] = useState(false),
    [status, tell] = useState('Sample · Review script')
  useEffect(() => () => abort.current?.abort(), [])
  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      if (i === scenes.length - 1) play(false)
      else choose(i + 1)
    }, 3800)
    return () => clearTimeout(timer)
  }, [i, playing, scenes.length])
  async function plan() {
    const controller = new AbortController()
    abort.current = controller
    work(true)
    tell('Planning with Gemini…')
    const timeout = setTimeout(() => controller.abort(), 20000)
    try {
      const data = await generate({ mode: 'plan', message: topic }, controller.signal)
      if (!data.scenes?.length) throw Error()
      choose(0)
      edit(data.scenes)
      tell('Gemini · Review script')
    } catch {
      tell('Could not generate · Previous script retained')
    } finally {
      clearTimeout(timeout)
      work(false)
    }
  }
  const scene = scenes[i]
  return (
    <>
      <div className={'pg-stage direction shot-' + i}>
        <div key={i} className="script">
          <p className="mono">
            {playing ? 'Preview' : status} / 0{i + 1}
          </p>
          <h3>{scene.title}</h3>
          <p>{scene.visual}</p>
          {playing ? (
            <p>“{scene.narration}”</p>
          ) : (
            <textarea
              aria-label="Narration"
              disabled={busy}
              value={scene.narration}
              onChange={(e) =>
                edit(scenes.map((n, k) => (k === i ? { ...n, narration: e.target.value } : n)))
              }
            />
          )}
        </div>
      </div>
      <div className="pg-controls">
        <input
          type="text"
          aria-label="Science topic"
          maxLength={120}
          value={topic}
          onChange={(e) => write(e.target.value)}
        />
        <button disabled={!gemini || busy || playing || !topic.trim()} onClick={plan}>
          {gemini === false ? 'Gemini offline' : 'Generate'}
        </button>
        {!playing &&
          scenes.map((s, k) => (
            <button key={k} disabled={busy} aria-pressed={k === i} onClick={() => choose(k)}>
              {k + 1}
            </button>
          ))}
        <button
          className="pg-hot"
          disabled={busy}
          onClick={() => {
            if (!playing) choose(0)
            play(!playing)
          }}
        >
          {playing ? 'Edit' : 'Approve & preview'}
        </button>
      </div>
    </>
  )
}
