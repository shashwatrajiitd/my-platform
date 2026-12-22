'use client'

import Link from 'next/link'
import { MusicButton } from '@/audio/Music'
import { useState, useEffect, useRef, type CSSProperties } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  LayoutGrid,
  Maximize,
  Minimize,
  Pause,
  Play,
  X,
} from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { chapters as mathChapters, number } from './chapters'
import { ControlTarget, GuideTarget, type Mode } from './shared'
import { scenes, physicalScenes } from './scenes'

import { connections, jump } from '../physics/connections'
import { physicsChapters } from '../physics/chapters'
const Orbit = dynamic(() => import('../physics/Orbit'), { ssr: false })
const Laboratory = dynamic(() => import('../physics/Laboratory'), { ssr: false })
const Hero = dynamic(() => import('./Universe'), { ssr: false })
const Lesson = dynamic(() => import('./Lesson'), { ssr: false })
const Sketchbook = dynamic(() => import('./Sketchbook'), { ssr: false })
const modes: Mode[] = ['experience', 'explore', 'understand']

function locationState(chapters: typeof mathChapters) {
  const [slug, choice] = location.hash.slice(1).split('/')
  const index = chapters.findIndex((c) => c.slug === slug)
  return { index, slug, mode: modes.find((m) => m === choice) ?? modes[0] }
}
const color = (chapter: (typeof mathChapters)[number]) => ({ '--tint': chapter.color }) as CSSProperties
function Landing({ paused, physics }: { paused: boolean; physics: boolean }) {
  const chapters = physics ? physicsChapters : mathChapters
  const offset = physics ? 6 : 0
  const wrap = useRef<HTMLDivElement>(null)
  const [lit, highlight] = useState(-1)
  const [visible, show] = useState(true)
  useEffect(() => {
    const root = wrap.current!
    const io = new IntersectionObserver(([entry]) => show(entry.isIntersecting))
    io.observe(root.querySelector('.mx-intro')!)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => io.disconnect()
    gsap.registerPlugin(ScrollTrigger)
    // Chapter hashes contain slashes. Let the gallery route them instead of
    // asking Lenis to treat every hash as a CSS selector.
    const lenis = new Lenis({ duration: 1.05, smoothWheel: true })
    const scroll = (time: number) => lenis.raf(time * 1000)
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(scroll)
    const context = gsap.context(() => {
      gsap.fromTo(
        '.mx-intro-copy',
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' },
      )
      gsap.to('.mx-intro-copy', {
        scale: 0.9,
        opacity: 0.1,
        scrollTrigger: { trigger: '.mx-intro', start: '10% top', end: 'bottom top', scrub: 0.45 },
      })
      gsap.utils.toArray<HTMLElement>('.mx-plate').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 36, opacity: 0.12 },
          { opacity: 1, y: 0, scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 75%', scrub: 0.35 } },
        )
      })
    }, root)
    return () => {
      io.disconnect()
      context.revert()
      gsap.ticker.remove(scroll)
      lenis.destroy()
    }
  }, [])
  return (
    <div ref={wrap}>
      <section
        className={'mx-intro' + (physics ? ' ph-cover' : '')}
        aria-label={physics ? 'Physics' : 'Mathematical universe'}
      >
        {physics ? (
          <>
            <Orbit paused={paused || !visible} />
            <div className="mx-intro-copy ph-intro">
              <p className="math-kicker">Part II　 /　 Physics</p>
              <h1>
                The Fabric
                <br />
                <i>of</i> Reality
              </h1>
              <p>Six experiments, from a single electron to the largest structures in the universe.</p>
            </div>
          </>
        ) : (
          <>
            <Hero active={lit} paused={paused || !visible} />
            <div className="mx-intro-copy">
              <p className="math-kicker">Six studies in mathematical art</p>
              <h1>
                Beauty <i>of</i>
                <br />
                Mathematics
              </h1>
              <p>
                An interactive exploration of infinity, chaos, symmetry, and the hidden structures of our
                universe.
              </p>
            </div>
            <div className="mx-targets">
              {chapters.map((c, i) => (
                <a
                  key={i}
                  href={'#' + c.slug}
                  aria-label={'Enter ' + c.title}
                  style={color(c)}
                  onMouseEnter={() => highlight(i)}
                  onMouseLeave={() => highlight(-1)}
                  onFocus={() => highlight(i)}
                  onBlur={() => highlight(-1)}
                >
                  <span className="math-kicker">
                    {number(i)} / {c.title}
                  </span>
                </a>
              ))}
            </div>
          </>
        )}
        <a href="#collection" className="mx-discover">
          Explore the collection <ArrowDown size={17} />
        </a>
      </section>
      <section className="mx-collection" id="collection">
        <div className="mx-heading">
          <h2>The collection</h2>
          <a href={physics ? '#laboratory' : '#sketchbook'}>
            {physics ? 'Open laboratory' : 'Open sketchbook'} <ArrowUpRight size={15} />
          </a>
        </div>
        <div className="mx-plates">
          {chapters.map((ch, i) => (
            <article className="mx-plate" style={color(ch)} key={i}>
              <a href={'#' + ch.slug} className="mx-shot">
                <Image
                  alt=""
                  fill
                  loading="lazy"
                  src={(physics ? '/physics/' : '/math/') + ch.slug + '.webp'}
                  sizes="(max-width: 750px) 92vw, 44vw"
                />
                <span className="math-kicker">
                  {number(i + offset)} / {ch.subject}
                </span>
                <span className="mx-plate-name">
                  {ch.title}
                  <ArrowUpRight />
                </span>
              </a>
              <div className="mx-plate-words">
                <p>{ch.question}</p>
                <div>
                  {modes.map((m) => (
                    <a key={m} href={'#' + ch.slug + '/' + m}>
                      {m}
                    </a>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
        <details className="mx-ratings">
          <summary>
            Curator’s notes <ChevronDown size={20} />
          </summary>
          <p>My subjective ratings for these visualizations, out of ten.</p>
          <div>
            <table>
              <thead>
                <tr>
                  <th>Chapter</th>
                  <th>Beauty</th>
                  <th>{physics ? 'Surprise' : 'Depth'}</th>
                  <th>Interaction</th>
                  <th>Difficulty</th>
                </tr>
              </thead>
              <tbody>
                {chapters.map((c) => (
                  <tr key={c.slug}>
                    <th>{c.title}</th>
                    {c.rating.map((x, j) => (
                      <td key={j}>{x}</td>
                    ))}
                    <td>{c.difficulty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        {physics ? (
          <a className="mx-extra" href="#laboratory">
            <span>
              Laboratory <i>15</i>
            </span>
            <span>
              More experiments <ArrowUpRight />
            </span>
          </a>
        ) : (
          <a className="mx-extra" href="#sketchbook">
            <span>
              Sketchbook <i>12</i>
            </span>
            <span>
              More mathematical ideas to play with <ArrowUpRight />
            </span>
          </a>
        )}
        <div className="mx-beyond">
          <Link prefetch={false} href="/universe">
            The Beauty of the Universe <ArrowUpRight size={19} />
          </Link>
          <Link prefetch={false} href={physics ? '/mathematics' : '/physics'}>
            {physics ? 'Part I · Mathematics' : 'Part II · Physics'} <ArrowUpRight size={17} />
          </Link>
        </div>
        <a href="#top" className="math-kicker">
          Back to top ↑
        </a>
      </section>
    </div>
  )
}

const initial = { slug: '', index: -1, mode: modes[0] }
export default function Gallery({ physics = false }: { physics?: boolean }) {
  const chapters = physics ? physicsChapters : mathChapters
  const [lessonTarget, place] = useState<HTMLElement | null>(null)
  const offset = physics ? 6 : 0
  const [{ slug, index, mode }, go] = useState(initial)
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  const [paused, pause] = useState(false),
    [ready, init] = useState(false)
  const [full, fill] = useState(false),
    [clean, hide] = useState(false)
  const inRoom = index >= 0,
    books = slug === (physics ? 'laboratory' : 'sketchbook'),
    home = !books && !inRoom
  const Chapter = (physics ? physicalScenes : scenes)[index],
    ch = chapters[index]
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const match = () => pause(motion.matches)
    function sync() {
      const n = locationState(chapters)
      go(n)
      init(true)
      hide(false)
    }
    sync()
    match()
    const screen = () => fill(!!document.fullscreenElement)
    window.addEventListener('hashchange', sync)
    document.addEventListener('fullscreenchange', screen)
    motion.addEventListener('change', match)
    return () => {
      window.removeEventListener('hashchange', sync)
      motion.removeEventListener('change', match)
      document.removeEventListener('fullscreenchange', screen)
    }
  }, [chapters])
  useEffect(() => {
    if (!ready) return
    const frame = requestAnimationFrame(() => {
      if (home && slug === 'collection') {
        document.getElementById('collection')?.scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        })
      } else window.scrollTo({ top: 0, behavior: 'instant' })
    })
    return () => cancelAnimationFrame(frame)
  }, [ready, slug, home])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (clean) hide(false)
        else if (!home) location.hash = 'collection'
      }
      if (
        (e.target as HTMLElement)?.closest('input,select,textarea,button') ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey
      )
        return
      if (inRoom && e.key.toLowerCase() === 'h') hide((v) => !v)
      if (!home && e.key === ' ') {
        e.preventDefault()
        pause((v) => !v)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [home, inRoom, clean])
  const related = connections[jump(slug)]
  const neighbor = (d: number) => chapters[(index + 6 + d) % 6]
  return (
    <main
      className={'math-app' + (home ? ' mx-at-home' : ' mx-room') + (clean ? ' mx-clean' : '')}
      style={ch ? color(ch) : undefined}
      id="top"
    >
      <div className="mx-bar">
        {home ? (
          <Link prefetch={false} className="mx-brand" href="/">
            <ArrowLeft size={17} /> Shashwat Raj
          </Link>
        ) : (
          <a className="mx-brand" href="#collection" aria-label="All chapters">
            <LayoutGrid size={17} />
            <span>All chapters</span>
          </a>
        )}
        {inRoom && (
          <div className="mx-modes">
            {modes.map((m) => (
              <a href={'#' + slug + '/' + m} key={m} aria-current={mode === m ? 'page' : undefined}>
                {m}
              </a>
            ))}
          </div>
        )}
        <div className="mx-actions">
          {home && (
            <Link prefetch={false} className="mx-map-link" href="/universe">
              The Beauty of the Universe <ArrowUpRight size={14} />
            </Link>
          )}
          {home && (
            <a className="mx-index" href="#collection">
              <LayoutGrid size={15} /> Chapters
            </a>
          )}
          <MusicButton className="math-icon" />
          <button
            className="math-icon"
            aria-label={paused ? 'Play motion' : 'Pause motion'}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          {inRoom && (
            <button
              aria-label="Hide interface"
              title="Hide interface (H)"
              onClick={() => hide(true)}
              className="math-icon"
            >
              <Maximize />
            </button>
          )}
          {books && (
            <a
              href="#collection"
              className="math-icon"
              aria-label={physics ? 'Close laboratory' : 'Close sketchbook'}
            >
              <X />
            </a>
          )}
        </div>
      </div>
      {ready &&
        (home ? (
          <Landing physics={physics} paused={paused} />
        ) : books ? (
          physics ? (
            <Laboratory paused={paused} />
          ) : (
            <Sketchbook paused={paused} />
          )
        ) : (
          <div className="mx-art" key={slug}>
            <div className="mx-band">
              <div>
                <p className="math-kicker">
                  {number(index + offset)} / {ch.subject}
                </p>
                <h1>{ch.title}</h1>
              </div>
              <div className="mx-arrows">
                <a
                  className="math-icon"
                  href={'#' + neighbor(-1).slug + '/' + mode}
                  aria-label={'Previous chapter, ' + neighbor(-1).title}
                >
                  <ArrowLeft />
                </a>
                <a
                  className="math-icon"
                  href={'#' + neighbor(1).slug + '/' + mode}
                  aria-label={'Next chapter, ' + neighbor(1).title}
                >
                  <ArrowRight />
                </a>
              </div>
            </div>
            <div className={'mx-stage mx-' + mode}>
              <div className="math-view">
                <ControlTarget.Provider value={target}>
                  <GuideTarget.Provider value={lessonTarget}>
                    <Chapter mode={mode} paused={paused} />
                  </GuideTarget.Provider>
                </ControlTarget.Provider>
              </div>
              {mode !== 'experience' && (
                <aside className="mx-panel" key={mode}>
                  {mode === 'explore' ? (
                    <>
                      <p className="math-kicker">Explore / {number(index + offset)}</p>
                      <h2>{ch.story}</h2>
                      <div className="math-controls" ref={setTarget} />
                    </>
                  ) : physics ? (
                    <>
                      <p className="math-kicker">Understand / {number(index + offset)}</p>
                      <h2>{ch.story}</h2>
                      <div ref={place} />
                    </>
                  ) : (
                    <Lesson index={index} paused={paused} />
                  )}
                  {mode === 'understand' && related && (
                    <Link prefetch={false} className="mx-tunnel" href={'/universe#' + related[0]}>
                      <span className="math-kicker">Watch the connection</span>
                      <span>
                        {related[1]} → {related[2]}
                      </span>
                    </Link>
                  )}
                  {mode === 'understand' && slug === 'cosmos' && (
                    <Link prefetch={false} className="mx-tunnel" href="/universe#intelligence">
                      <span className="math-kicker">Into intelligence</span>
                      <span>The cosmic web → Neural networks</span>
                    </Link>
                  )}
                </aside>
              )}
            </div>
            {clean && (
              <div className="mx-resume">
                {typeof document !== 'undefined' && document.fullscreenEnabled && (
                  <button
                    className="math-icon"
                    title="Full screen"
                    aria-label="Toggle full screen"
                    onClick={() =>
                      void (
                        full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
                      ).catch(() => {})
                    }
                  >
                    {full ? <Minimize /> : <Maximize />}
                  </button>
                )}
                <button
                  className="math-icon"
                  title="Show interface (H)"
                  aria-label="Show interface"
                  onClick={() => hide(false)}
                >
                  <X />
                </button>
              </div>
            )}
          </div>
        ))}
    </main>
  )
}
