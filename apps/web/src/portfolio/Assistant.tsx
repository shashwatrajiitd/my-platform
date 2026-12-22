import { ArrowRight, ArrowUp, Download, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { SafeMarkdown } from '@/components/shared/SafeMarkdown'
import { ragClient } from '@/services/rag-client'
import { answer, topics } from './knowledge'
import { generate, useGemini } from './useGemini'
import { resume } from './content'

const prompts = ['What does he do at Turgon AI?', 'Show me his projects', 'How does he test agents?']
type Turn = { query: string; text: string; topic?: (typeof topics)[number]; sources?: string[] }

export default function Assistant() {
  const gemini = useGemini()
  const [privateMode, toggle] = useState(false)
  const online = !privateMode && (gemini || Boolean(process.env.NEXT_PUBLIC_API_URL))
  const [history, set] = useState<Turn[]>([])
  const [query, write] = useState('')
  const [loading, wait] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const request = useRef<AbortController>()
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    const el = log.current!
    el.scrollTop = el.scrollHeight
  }, [history])
  async function send(raw: string) {
    const message = raw.trim()
    if (!message || loading) return
    input.current?.focus()
    write('')
    const last = history.at(-1)?.topic
    const local = answer(message, last)
    const append = (text: string, sources?: string[], topic = local.topic) =>
      set([...history, { query: message, text, topic, sources }])
    const offline = () => append(local.text, ['On device', local.topic?.title || 'Contact'])
    if (!online) return offline()
    const controller = new AbortController()
    request.current = controller
    const timeout = setTimeout(() => controller.abort(), 18000)
    wait(true)
    append('')
    let text = '',
      sources: string[] = []
    try {
      if (gemini) {
        const result = await generate({ mode: 'chat', message, previous: last?.title }, controller.signal)
        const topic = topics.find((t) => t.title === result.source)
        append(result.answer, ['Gemini', result.source], topic)
        return
      }
      await ragClient.streamChat(
        { message: last ? 'Previous topic: ' + last.title + '\n' + message : message, profile: 'developer' },
        (event) => {
          if (!event.done && event.token) {
            text += event.token
            append(text)
          }
          if (event.sources) sources = Array.from(new Set(event.sources.map((s) => s.title)))
        },
        { signal: controller.signal },
      )
      if (sources.length && text) append(text, sources)
      else offline()
    } catch {
      offline()
    } finally {
      clearTimeout(timeout)
      wait(false)
    }
  }
  return (
    <div className="assistant">
      <p className="mono">
        <Sparkles className="accent" size={18} /> Portfolio assistant
      </p>
      <div className="conversation" ref={log} role="log">
        <h2>
          Ask about Shashwat<em>.</em>
        </h2>
        <p>Explore his work, background and technical decisions.</p>
        {!history.length && (
          <div className="prompts">
            {prompts.map((q) => (
              <button onClick={() => send(q)} key={q}>
                {q}
                <ArrowRight size={17} />
              </button>
            ))}
            <a download href={resume}>
              Download résumé
              <Download size={17} />
            </a>
          </div>
        )}
        {history.map(({ query, text, topic, sources }, i) => (
          <div key={i} className="turn">
            <p>{query}</p>
            <SafeMarkdown text={text || 'Searching…'} />
            {text && (
              <a href={'#' + (topic?.section || 'contact')}>
                {sources?.join(' · ') || topic?.title || 'Contact'} <ArrowRight size={14} />
              </a>
            )}
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(query)
        }}
      >
        <input
          ref={input}
          data-focus
          value={query}
          onChange={(e) => write(e.target.value)}
          placeholder="Ask a question…"
          aria-label="Ask a question"
          maxLength={550}
        />
        <button className="circle solid" aria-label="Send question" disabled={!query.trim() || loading}>
          <ArrowUp />
        </button>
      </form>
      <small>
        {online ? 'Questions go to Gemini' : 'Answers stay on this device'}
        {(gemini || process.env.NEXT_PUBLIC_API_URL) && (
          <>
            {' '}
            ·{' '}
            <button disabled={loading} onClick={() => toggle(!privateMode)}>
              {online ? 'Use on-device AI' : 'Use Gemini'}
            </button>
          </>
        )}
      </small>
    </div>
  )
}
