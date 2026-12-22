import { useEffect, useRef, useState } from 'react'
import { usePlaying } from './hooks'

export function Frames() {
  const [frame, seek] = useState(7),
    ref = useRef<HTMLDivElement>(null)
  const p = frame / 35
  const n = Math.min(2, Math.floor(p * 3))
  useEffect(() => {
    ref.current!.scrollTop = ref.current!.clientHeight * 4 * 0.2
  }, [])
  return (
    <>
      <div className="pg-stage film">
        <div
          ref={ref}
          className="film-roll"
          tabIndex={0}
          aria-label="Scroll to move through frames"
          onScroll={(e) => {
            const t = e.currentTarget
            seek(Math.round((35 * t.scrollTop) / (t.scrollHeight - t.clientHeight)))
          }}
        >
          <div style={{ height: '500%' }}>
            <div className="sticky-shot">
              <div
                className="film-strip"
                style={{
                  backgroundPosition: (frame % 6) * 20 + '% ' + Math.floor(frame / 6) * 20 + '%',
                  transform:
                    'translateX(' + (p - 0.5) * 8 + '%) scale(' + (1.08 + 0.48 * Math.sin(p * 3.14)) + ')',
                }}
              />
              <div style={{ transform: 'translateY(' + -p * 60 + '%)' }} className="shot-caption">
                <span className="mono">KEPLER / 0{n + 1}</span>
                <h3 key={n}>{['Ignition', 'Alignment', 'Return'][n]}</h3>
              </div>
              <div className="film-dial" style={{ transform: 'translateX(' + -p * 65 + '%)' }} />
            </div>
          </div>
        </div>
      </div>
      <div className="pg-controls">
        <label>
          Frame {String(frame + 1).padStart(2, '0')} / 36{' '}
          <input
            type="range"
            min={0}
            max={35}
            value={frame}
            onChange={(e) => {
              const t = ref.current!
              t.scrollTop = (+e.target.value / 35) * (t.scrollHeight - t.clientHeight)
            }}
          />
        </label>
      </div>
    </>
  )
}

export function Cinema() {
  const ref = useRef<HTMLVideoElement>(null)
  const [play, run] = usePlaying(),
    [t, seek] = useState(0),
    [wide, crop] = useState(false),
    [grade, set] = useState(0)
  useEffect(() => {
    const video = ref.current!
    if (play)
      video.play().catch(() => {
        if (!video.paused) return
        run(false)
      })
    else video.pause()
  }, [play, run])
  return (
    <>
      <div className="pg-stage film">
        <video
          ref={ref}
          playsInline
          muted
          preload="auto"
          loop
          aria-label="Eight interlocking rings revolving around a luminous core"
          onTimeUpdate={(e) => seek(e.currentTarget.currentTime)}
          style={{
            height: wide ? '82%' : '100%',
            objectFit: wide ? 'contain' : 'cover',
            filter: [
              'none',
              'grayscale(1) contrast(1.25)',
              'hue-rotate(158deg) saturate(1.7)',
              'sepia(.65) contrast(1.2)',
            ][grade],
          }}
        >
          <source src="/play/kepler.mp4" type="video/mp4" />
          <source src="/play/kepler.webm" type="video/webm" />
        </video>
        <span className="pg-stat">KEPLER / {t.toFixed(2)} s · 24 FPS</span>
      </div>
      <div className="pg-controls">
        <button className="pg-hot" onClick={() => run(!play)}>
          {play ? 'Pause' : 'Play'}
        </button>
        <input
          aria-label="Seek video"
          type="range"
          min="0"
          max="5.96"
          step=".01"
          value={t}
          onChange={(e) => {
            run(false)
            seek(+e.target.value)
            ref.current!.currentTime = +e.target.value
          }}
        />
        <select aria-label="Color grade" value={grade} onChange={(e) => set(+e.target.value)}>
          {['Original', 'Noir', 'Glacier', 'Amber'].map((x, i) => (
            <option key={x} value={i}>
              {x}
            </option>
          ))}
        </select>
        <button aria-pressed={wide} onClick={() => crop(!wide)}>
          Letterbox
        </button>
      </div>
    </>
  )
}
