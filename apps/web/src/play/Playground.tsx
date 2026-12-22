'use client'

import Link from 'next/link'
import { MusicButton } from '@/audio/Music'
import { ArrowLeft, ArrowRight, ArrowUpRight, Grid2X2, Maximize, Minimize, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { catalog, groups } from './catalog'

const Stage = dynamic(() => import('./Stage'), {
  ssr: false,
  loading: () => <div className="pg-loading mono">Loading experiment…</div>,
})
const Guide = dynamic(() => import('./Guide'))
const find = () => catalog.findIndex((item) => item.slug === location.hash.slice(1))
function matches(index: number, q: string) {
  const item = catalog[index]
  return [item.name, item.topic, item.hint, item.tools || '', ...item.effects, ...item.techniques].some((s) =>
    s.toLowerCase().includes(q.toLowerCase().trim()),
  )
}

export default function Playground() {
  const [active, setActive] = useState(-1)
  const [group, filter] = useState('All')
  const [query, search] = useState('')
  const [full, expand] = useState(false)
  const [show, toggle] = useState(false)
  const [ready, mark] = useState(false)
  const lastY = useRef(0)
  const item = catalog[active]
  useEffect(() => {
    function sync() {
      const next = find()
      if (next !== -1 && !document.querySelector('.pg-view')) lastY.current = scrollY
      setActive(next)
      toggle(false)
      expand(false)
      mark(true)
      requestAnimationFrame(() =>
        window.scrollTo({ top: next === -1 ? lastY.current : 0, behavior: 'instant' }),
      )
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (show) toggle(false)
        else if (full) expand(false)
        else if (item) location.hash = ''
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [item, full, show])
  const visible = catalog.filter((d, i) => (group === 'All' || d.group === group) && matches(i, query))
  const prev = catalog[(active + catalog.length - 1) % catalog.length],
    next = catalog[(active + 1) % catalog.length]
  return (
    <main className={'pg' + (full ? ' pg-focus' : '')}>
      <div className="pg-bar">
        <Link prefetch={false} href="/" aria-label="Portfolio home" className="pg-home">
          <ArrowLeft size={18} /> Shashwat Raj
        </Link>
        {item ? (
          <a href="#all" className="pg-index">
            <Grid2X2 size={16} /> All experiments
          </a>
        ) : (
          <span className="mono">Interactive collection / 20</span>
        )}
        <div className="pg-switch">
          {item ? (
            <>
              <a className="circle" href={'#' + prev.slug} aria-label="Previous experiment">
                <ArrowLeft />
              </a>
              <span className="mono">{item.number} / 20</span>
              <a className="circle" href={'#' + next.slug} aria-label="Next experiment">
                <ArrowRight />
              </a>
            </>
          ) : (
            <Link prefetch={false} href="/#lab" className="pg-return">
              Back to lab <ArrowUpRight size={16} />
            </Link>
          )}
          <MusicButton className="circle pg-music" />
        </div>
      </div>
      {!ready ? (
        <div className="pg-loading" />
      ) : item ? (
        <div key={item.slug} className="pg-view">
          <div className="pg-title">
            <div>
              <p className="mono">
                <em>{item.number}</em> / {item.topic}
              </p>
              <h2>{item.name}</h2>
            </div>
            <div className="pg-tools">
              <button className="pill" onClick={() => toggle(true)}>
                Field notes
              </button>
              <button
                className="circle"
                aria-label={full ? 'Exit focus mode' : 'Focus mode'}
                onClick={() => expand(!full)}
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            </div>
          </div>
          <div className="stage-wrap">
            <Stage slug={item.slug} />
          </div>
          <div className="pg-hint">
            <p>{item.hint}</p>
            <a href={'#' + next.slug}>
              Next · {next.name} <ArrowRight size={16} />
            </a>
          </div>
        </div>
      ) : (
        <>
          <div className="pg-intro">
            <h2>
              Playground<em>.</em>
            </h2>
            <p>
              Twenty experiments in graphics, sound, AI and interaction. Pick one and change how it works.
              <button className="pg-index-button" onClick={() => toggle(true)}>
                Concept index <ArrowUpRight size={17} />
              </button>
            </p>
          </div>
          <div className="pg-browser">
            <div className="pg-groups">
              {groups.map((name) => (
                <button key={name} aria-pressed={name === group} onClick={() => filter(name)}>
                  {name}
                </button>
              ))}
            </div>
            <label>
              <Search size={17} />
              <input
                aria-label="Search experiments"
                value={query}
                placeholder="Search techniques"
                onChange={(e) => search(e.target.value)}
              />
              {query && (
                <button aria-label="Clear search" onClick={() => search('')}>
                  <X size={16} />
                </button>
              )}
            </label>
          </div>
          <div className="pg-grid">
            {visible.map((entry, i) => (
              <a className="pg-card" key={entry.slug} href={'#' + entry.slug}>
                <div className="pg-thumb">
                  <Image
                    src={'/play/' + entry.slug + '.webp'}
                    alt=""
                    width="800"
                    height="480"
                    loading={i < 4 ? 'eager' : 'lazy'}
                  />
                  <span className="mono">{entry.number}</span>
                </div>
                <div>
                  <div>
                    <h3>{entry.name}</h3>
                    <p>{entry.topic}</p>
                  </div>
                  <ArrowUpRight />
                </div>
              </a>
            ))}
            {!visible.length && (
              <button
                className="pill"
                onClick={() => {
                  filter('All')
                  search('')
                }}
              >
                No matches · Reset filters
              </button>
            )}
          </div>
        </>
      )}
      {show && <Guide index={active} close={() => toggle(false)} query={query} />}
    </main>
  )
}
