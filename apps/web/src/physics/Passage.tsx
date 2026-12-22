'use client'
import Link from 'next/link'
import { MusicButton } from '@/audio/Music'
import { useState, useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react'
import { passage } from './transitionArt'
import { connections } from './connections'
import { frames } from '@/play/hooks'
import { number } from '@/math/chapters'

export default function Passage() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [index, set] = useState(0),
    [progress, move] = useState(0),
    [play, run] = useState(false),
    [fallback, warn] = useState(false)
  const state = useRef({ index, play, percent: progress })
  state.current = { index, play, percent: progress }
  const [, from, to, one, two, body] = connections[index]
  const href = (s: string) =>
    s === 'lab' ? '/?tool=neural#lab' : (s === 'cosmos' || s === two ? '/physics#' : '/mathematics#') + s
  useEffect(() => {
    function read() {
      const i = connections.findIndex(([key]) => '#' + key === location.hash)
      set(Math.max(0, i))
      move(0)
    }
    read()
    run(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    window.addEventListener('hashchange', read)
    const stop = passage(canvas.current!, state)
    if (!stop) warn(true)
    return () => {
      stop?.()
      window.removeEventListener('hashchange', read)
    }
  }, [])
  useEffect(() => {
    if (!play) return
    let value = state.current.percent
    return frames((_, dt) => {
      value += dt / 10
      if (value >= 1) {
        if (index === connections.length - 1) {
          move(1)
          run(false)
        } else {
          move(0)
          set(index + 1)
          history.replaceState(null, '', '#' + connections[index + 1][0])
        }
      } else move(value)
    })
  }, [play, index])
  function go(i: number) {
    const n = (i + connections.length) % connections.length
    set(n)
    move(0)
    history.replaceState(null, '', '#' + connections[n][0])
  }
  return (
    <main className="uv">
      <div className="uv-bar">
        <Link prefetch={false} href="/">
          <ArrowLeft size={16} /> Shashwat Raj
        </Link>
        <Link prefetch={false} href="/mathematics">
          I　Mathematics
        </Link>
        <Link prefetch={false} href="/physics">
          II　Physics
        </Link>
        <MusicButton className="circle uv-music" />
      </div>
      <div className="uv-intro">
        <div>
          <h1>
            The Beauty <i>of</i>
            <br />
            the Universe
          </h1>
          <p>An exploration of the mathematical structures and physical laws that shape reality.</p>
        </div>
        <div className="uv-figure">
          <canvas className="uv-stars" aria-label={from + ' transforming into ' + to} ref={canvas} />
          {fallback && (
            <div
              className="uv-still"
              style={{
                backgroundImage: 'url(/' + (index === 5 ? 'math/chaos' : 'physics/' + two) + '.webp)',
              }}
            />
          )}
        </div>
      </div>
      <div className="uv-controls">
        <div className="uv-caption" key={index}>
          <p className="mono">Connection {number(index)} / 06</p>
          <h2>
            <Link prefetch={false} href={href(one)}>
              {from}
              <ArrowUpRight />
            </Link>
            <ArrowRight size={23} />
            <Link prefetch={false} href={href(two)}>
              {to}
              <ArrowUpRight />
            </Link>
          </h2>
          <p>
            {body}{' '}
            {two === 'lab' && (
              <Link prefetch={false} href="/#work" className="uv-work">
                Selected work <ArrowUpRight size={14} />
              </Link>
            )}
          </p>
        </div>
        <div className="uv-player">
          <div>
            <button onClick={() => go(index - 1)} aria-label="Previous connection">
              <ArrowLeft />
            </button>
            <button
              onClick={() => {
                if (progress >= 1) {
                  go(0)
                }
                run(!play)
              }}
              aria-label={play ? 'Pause journey' : 'Play journey'}
            >
              {play ? <Pause /> : <Play />}
            </button>
            <button onClick={() => go(index + 1)} aria-label="Next connection">
              <ArrowRight />
            </button>
            <input
              aria-label="Transformation"
              type="range"
              min="0"
              max="1"
              step=".001"
              value={progress}
              onChange={(e) => {
                run(false)
                move(+e.target.value)
              }}
            />
          </div>
          <div>
            {connections.map(([key, label], i) => (
              <button
                aria-label={label}
                aria-current={index === i ? 'step' : undefined}
                onClick={() => go(i)}
                key={key}
              >
                {number(i)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
