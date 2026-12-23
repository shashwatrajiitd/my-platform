'use client'
import { useRef, useState, useEffect, useMemo, useCallback } from 'react'
import { ArrowUpLeft, ArrowRight, ArrowLeft, Play, Pause, Link2, AudioLines, VolumeX } from 'lucide-react'
import { createScore } from './score'
import { AtlasMap } from './AtlasMap'
import { Intake } from './Intake'
import type { Shot } from './rail'
import { Delivery, Dream, Race, Figures } from './OutcomesView'
import { improve, undecided, type Vote } from './outcomes'
import { chapters, settings, layers } from './content'
import { Workflow } from './Workflow'
import { Core, type Actions } from './Core'
import { run, demo } from './simulation'
import { gateId, snapshot, timeline } from './timeline'
import type { Decision } from './schema'

import { Reader } from './Reader'
import { seed, encode, decode } from './replay'
const step = () => Math.max(680, innerHeight * 1.36)
const label = (n: number) => String(n).padStart(2, '0')

export default function Walkthrough() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [choices, edit] = useState<Decision[]>([])
  const [at, seek] = useState(0)
  const [focus, ride] = useState<string>()
  const score = useRef<ReturnType<typeof createScore>>()
  const [sound, listen] = useState(false)
  useEffect(() => {
    function silence() {
      score.current?.dispose()
      score.current = undefined
      listen(false)
    }
    function onVisibility() {
      if (document.hidden) silence()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', silence)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', silence)
    }
  }, [])
  function music() {
    if (score.current) {
      score.current.dispose()
      score.current = undefined
    } else score.current = createScore()
    listen(!!score.current)
  }
  const [playing, play] = useState(false)
  const [still, freeze] = useState(false)
  const [ready, init] = useState(false)
  const [size, measure] = useState(900)
  const [landing, land] = useState<number | null>(null)
  const [openTrace, reveal] = useState(false)
  const [votes, setVotes] = useState<Vote[]>(undecided)
  const [config, select] = useState('apply')
  const [path, onTrace] = useState(0)
  function vote(index: number, value: Vote) {
    setVotes((prev) => prev.map((v, i) => (i === index ? value : value === null ? null : v)))
  }
  const [copied, copy] = useState('')
  const [example, setExample] = useState(false)
  const drag = useRef<Shot['pointer']>()
  const timer = useRef(0)
  const trace = useMemo(() => run(seed, choices), [choices])
  const second = useMemo(() => improve(seed, trace, votes), [trace, votes])
  const route = useMemo(() => timeline(trace), [trace])
  const index = Math.min(route.length - 1, Math.max(0, Math.floor(at)))
  const visit = route[index]
  const { chapter, layer } = visit
  const [figure, title, line, law] = chapters[chapter - 1]
  const p = at - index
  const live = snapshot(trace, visit, p, focus)
  live.trace = path
  live.config = config
  live.votes = votes
  if (second) live.race = { first: trace, second }
  const shot = useRef<Shot>({ route: [], position: 0, live, level: 0, layer: 0 })
  shot.current = { position: at, route: route.map((v) => v.chapter), live, level: 0, layer }

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const preference = () => freeze(media.matches || new URLSearchParams(location.search).has('still'))
    preference()
    media.addEventListener('change', preference)
    const params = new URLSearchParams(location.search)
    const resize = () => measure(step())
    resize()
    function restore() {
      const restored = decode(location.hash)
      if (!restored) return false
      cancelAnimationFrame(timer.current)
      play(false)
      setExample(false)
      edit(restored.choices)
      setVotes(restored.votes)
      select(restored.choices.find((d) => d.prompt === 'configure')?.value ?? 'apply')
      land(restored.at)
      return true
    }
    window.addEventListener('hashchange', restore)
    if (!restore() && params.has('signed')) {
      edit([{ prompt: 'sign', value: 'sign' }])
      land(0.69)
    }
    const scroll = () => seek(Math.max(0, scrollY / step()))
    scroll()
    const pause = () => {
      cancelAnimationFrame(timer.current)
      play(false)
    }
    const key = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', 'Escape'].includes(e.key)) pause()
    }
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('resize', resize)
    window.addEventListener('wheel', pause, { passive: true })
    window.addEventListener('touchstart', pause, { passive: true })
    window.addEventListener('keydown', key)
    init(true)
    return () => {
      media.removeEventListener('change', preference)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', resize)
      window.removeEventListener('hashchange', restore)
      window.removeEventListener('wheel', pause)
      window.removeEventListener('touchstart', pause)
      window.removeEventListener('keydown', key)
      cancelAnimationFrame(timer.current)
    }
  }, [])
  useEffect(() => {
    // Retry choices insert physical stations. Restore only once React has
    // committed the new track length and measured the viewport.
    if (landing === null || !ready || still) return
    scrollTo({ top: size * landing, behavior: 'instant' })
    seek(landing)
    land(null)
  }, [landing, ready, size, route.length, still])
  useEffect(() => {
    if (still) {
      listen(false)
      play(false)
      return
    }
    if (!ready) return
    const controller = new AbortController()
    const failed = () => {
      if (!controller.signal.aborted) freeze(true)
    }
    void import('./rail')
      .then(({ rail }) => {
        if (controller.signal.aborted || !canvas.current) return
        return rail(
          canvas.current,
          () => {
            const s = shot.current
            s.pointer = drag.current
            s.score = score.current
            return s
          },
          failed,
          controller.signal,
        )
      })
      .catch(failed)
    return () => {
      controller.abort()
      score.current?.dispose()
      score.current = undefined
    }
  }, [still, ready])

  useEffect(() => {
    onTrace(0)
    reveal(false)
    ride(undefined)
    drag.current = undefined
  }, [index])
  const go = useCallback(
    (to: number, fraction = 0.35, instant = false) => {
      play(false)
      cancelAnimationFrame(timer.current)
      const y = (Math.min(route.length - 1, Math.max(0, to)) + fraction) * step()
      scrollTo({ top: y, behavior: instant || still ? 'instant' : 'smooth' })
    },
    [route.length, still],
  )
  function raceAgain() {
    if (still) {
      go(index + 1, 0.75, true)
      return
    }
    go(index + 1, 0)
    const begin = performance.now() + 750
    function race(now: number) {
      const t = Math.min(1, (now - begin) / 7000)
      if (t >= 0) scrollTo({ top: step() * (index + 1 + 0.75 * t), behavior: 'instant' })
      if (t < 1) timer.current = requestAnimationFrame(race)
    }
    timer.current = requestAnimationFrame(race)
  }
  function perform(prompt: string, value: string, advance = true) {
    const existing = choices.findIndex((d) => d.prompt === prompt)
    const before = existing < 0 ? trace.decisions : trace.decisions.slice(0, existing)
    const next = run(seed, [...before, { prompt, value }])
    if (next.decisions.length === before.length) return
    edit(next.decisions)
    setVotes(undecided)
    if (playing) return
    if (advance) {
      go(index, 0.71, true)
      const start = performance.now()
      const move = (now: number) => {
        if (now - start > 540) go(index + 1, 0.28)
        else timer.current = requestAnimationFrame(move)
      }
      timer.current = requestAnimationFrame(move)
    } else if (prompt === 'start' || prompt.startsWith('corrupt')) {
      go(index, 0.04, true)
      const start = performance.now()
      function enact(now: number) {
        const t = Math.min(1, (now - start) / 3300)
        scrollTo({ top: (index + 0.04 + 0.64 * t) * step(), behavior: 'instant' })
        if (t < 1) timer.current = requestAnimationFrame(enact)
      }
      timer.current = requestAnimationFrame(enact)
    } else go(index, 0.65, true)
  }
  const prompt = trace.waiting
  const due = prompt?.chapter === chapter && (chapter !== 8 || prompt.id === gateId(visit))
  const future =
    !!prompt &&
    ((prompt.chapter < chapter && prompt.chapter < 5) ||
      (chapter >= 6 && chapter <= 8 && prompt.chapter === 5) ||
      (prompt.chapter === 8 && layer > prompt.layer) ||
      (chapter > 8 && prompt.chapter < chapter))
  const tick = useRef(() => {})
  tick.current = () => {
    if (
      p > (chapter === 5 ? 0.12 : prompt?.id === 'revenue' ? 0.26 : chapter === 3 ? 0.48 : 0.59) &&
      due &&
      prompt
    )
      perform(prompt.id, prompt.id === 'configure' ? config : prompt.options[0][0], false)
    if (chapter === 10 && p > 0.27 + votes.indexOf(null) * 0.17 && votes.includes(null))
      vote(votes.indexOf(null), true)
    if (index === route.length - 1 && p > 0.69) play(false)
  }
  useEffect(() => {
    if (!playing) return
    let previous = performance.now(),
      frame = 0,
      y = scrollY / step()
    function loop(now: number) {
      if (!document.hidden) {
        const s = shot.current
        const duration =
          s.layer === 2 && s.route[Math.floor(s.position)] === 7
            ? 7000
            : s.layer === 2
              ? 2900
              : s.layer === 3
                ? 4000
                : 5100
        y += Math.max(0, Math.min(90, now - previous)) / duration
        scrollTo({ top: y * step(), behavior: 'instant' })
        tick.current()
      }
      previous = now
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [playing])
  function playCheck(offset: number) {
    const target = index + offset
    go(target, 0.03, offset === 0)
    const start = performance.now() + offset * 680
    function review(now: number) {
      const t = Math.min(1, (now - start) / 3800)
      if (t >= 0) scrollTo({ top: (target + 0.03 + 0.66 * t) * step(), behavior: 'instant' })
      if (t < 1) timer.current = requestAnimationFrame(review)
    }
    timer.current = requestAnimationFrame(review)
  }
  const actions: Actions = {
    run: trace,
    visit,
    live,
    choose: perform,
    next: () => (chapter === 6 ? playCheck(1) : go(index + 1)),
    ride,
    stir: (i) => {
      drag.current = { index: i, x: 0.5, y: 0.5 }
    },
    hold: (t) => {
      canvas.current?.parentElement?.style.setProperty('--gate-progress', String(t))
    },
    replayCheck: () => playCheck(0),
  }
  function skip(c: number) {
    const which = route.findIndex(
      (v) => v.chapter === c && (c !== 8 || prompt?.chapter !== 8 || gateId(v) === prompt.id),
    )
    go(which, c === 9 && trace.result ? 0.69 : 0.35)
  }
  const waiting = prompt && future
  function defaults() {
    let resolved = demo(seed, choices, chapter >= 6 && chapter <= 8 ? 7 : Math.min(chapter - 1, 9))
    while (resolved.waiting?.chapter === 8 && resolved.waiting.layer < layer) {
      resolved = demo(seed, [...resolved.decisions, { prompt: resolved.waiting.id, value: 'approve' }], 7)
    }
    edit(resolved.decisions)
    if (chapter >= 11) setVotes([true, true, true])
    setExample(true)
  }
  if (still) return <Reader visible />
  return (
    <div
      style={{ height: (route.length - 0.18) * size + 'px', paddingTop: '100vh', boxSizing: 'content-box' }}
    >
      <main className="atlas" data-ch={chapter} data-layer={layer} data-mode={still ? 'still' : 'live'}>
        {!still && (
          <canvas
            aria-hidden="true"
            ref={canvas}
            onPointerDown={(e) => {
              drag.current = { index: -1, x: e.clientX / innerWidth, y: e.clientY / innerHeight }
            }}
            onPointerMove={(e) => {
              if (e.buttons)
                drag.current = { index: -1, x: e.clientX / innerWidth, y: e.clientY / innerHeight }
            }}
          />
        )}
        <div className="atl-head mono">
          <a href="/#experience">
            <ArrowUpLeft size={16} /> Portfolio
          </a>
          <span>Simulated run</span>
          <div className="atl-tools">
            <button aria-label="Sound" aria-pressed={sound} onClick={music}>
              {sound ? <AudioLines size={18} /> : <VolumeX size={17} />}
            </button>
            <button
              className="atl-share"
              aria-label="Share this run"
              onClick={async () => {
                const url = location.origin + '/walkthrough' + encode(choices, votes, at)
                history.replaceState(history.state, '', url)
                try {
                  await navigator.clipboard.writeText(url)
                  copy('Copied')
                } catch {
                  copy('Link in address bar')
                }
                setTimeout(() => copy(''), 2500)
              }}
            >
              <Link2 size={17} />
              {copied && <span role="status">{copied}</span>}
            </button>
            <button
              className="atl-play"
              onClick={() => {
                cancelAnimationFrame(timer.current)
                if (!playing && (future || index === route.length - 1)) {
                  go(0, 0, true)
                  edit([])
                  setVotes(undecided)
                }
                if (!playing) setExample(true)
                play(!playing)
              }}
            >
              {playing ? <Pause size={14} /> : <Play size={14} />}
              {playing ? 'Pause' : 'Play all'}
            </button>
          </div>
        </div>
        {chapter === 1 && (
          <>
            <Figures />
            <div
              className="atl-words mono"
              style={{
                opacity: Math.max(0, Math.min(1, (p - 0.68) * 9)),
                transform: 'translateY(' + -p * 75 + 'px)',
              }}
            >
              Scope　·　Systems　·　Outcome　·　Friday
            </div>
          </>
        )}
        {chapter === 12 && !waiting && (
          <AtlasMap
            run={trace}
            second={second}
            votes={votes}
            p={p}
            restart={() => {
              go(0, 0, true)
              edit([])
              setVotes(undecided)
              select('apply')
              setExample(false)
            }}
          />
        )}
        {[4, 5, 7, 8, 9].includes(chapter) && !waiting && (
          <Workflow
            actions={actions}
            key={'workflow-' + visit.id + (chapter === 4 ? config : '')}
            p={p}
            select={select}
            openTrace={() => reveal(true)}
          />
        )}
        {chapter === 6 &&
          layers.map((name, i) => (
            <div key={name} className="atl-stage" data-active={layer === i}>
              <span data-anchor={'label-' + i}>{name}</span>
              <small data-anchor={'detail-' + i}>
                {['Mixed files', 'Remove repeats', 'Fix fields', 'Group totals'][i]}
              </small>
            </div>
          ))}
        <div className="atl-copy" key={visit.id}>
          <div className="mono">
            Atlas　/　<em>{label(chapter)} of 12</em>
            {layer > 0 && <>　·　{layers[layer]}</>}
          </div>
          <h1>{chapter === 1 && live.events.some((e) => e.kind === 'signed') ? 'Project signed.' : title}</h1>
          <p>{line}</p>
          {settings.showOwnership && settings.ownedChapters.includes(chapter) && <small>I built this</small>}
          {waiting ? (
            <div className="atl-actions">
              <button className="pill solid" onClick={() => skip(prompt.chapter)}>
                Return to decision
              </button>
              <button onClick={defaults}>Use example</button>
            </div>
          ) : chapter === 12 ? null : chapter >= 2 && chapter <= 4 ? (
            <Intake actions={actions} p={p} config={config} select={select} />
          ) : chapter >= 5 && chapter <= 8 ? (
            <Core {...actions} />
          ) : chapter === 9 ? (
            <Delivery
              {...actions}
              showAccepted={() => go(index, 0.7)}
              onTrace={onTrace}
              open={openTrace}
              closeTrace={() => reveal(false)}
            />
          ) : chapter === 10 ? (
            <Dream run={trace} votes={votes} vote={vote} next={raceAgain} />
          ) : chapter === 11 ? (
            second ? (
              <Race run={trace} second={second} p={p} next={actions.next} />
            ) : (
              <button className="pill solid" onClick={() => skip(10)}>
                Review proposals
              </button>
            )
          ) : due && prompt ? (
            <>
              <div className="atl-note">{prompt.question}</div>
              <div className="atl-actions">
                {prompt.options.map(([value, text]) => (
                  <button
                    className="pill"
                    key={value}
                    onClick={() => perform(prompt.id, value, prompt.id !== 'revenue')}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button className="pill solid" onClick={() => go(index === route.length - 1 ? 0 : index + 1)}>
              Continue <ArrowRight />
            </button>
          )}
        </div>
        <div className="atl-foot mono">
          <span>
            Fig. {label(chapter + 1)}　──　{figure}
            <small>
              {law}
              {example ? ' · example choices' : ''}
            </small>
          </span>
          <div className="atl-steps">
            {chapters.map(([name], i) => (
              <button
                key={name}
                aria-label={'Chapter ' + (i + 1) + ' ' + name}
                aria-current={i + 1 === chapter ? 'step' : undefined}
                onClick={() => skip(i + 1)}
              >
                {label(i + 1)}
              </button>
            ))}
          </div>
          <div className="atl-arrows">
            <select
              value={chapter}
              aria-label="Choose chapter"
              onChange={(event) => skip(Number(event.target.value))}
            >
              {chapters.map(([name], i) => (
                <option key={name} value={i + 1}>
                  {label(i + 1)} · {name}
                </option>
              ))}
            </select>
            <button
              className="circle"
              onClick={() => go(index - 1)}
              aria-label="Previous scene"
              disabled={index === 0}
            >
              <ArrowLeft />
            </button>
            <button
              className="circle"
              onClick={() => go(index + 1)}
              aria-label="Next scene"
              disabled={index === route.length - 1}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
        <div className="atl-progress" style={{ transform: 'scaleX(' + at / (route.length - 0.18) + ')' }} />
      </main>
      <Reader visible={false} />
    </div>
  )
}
