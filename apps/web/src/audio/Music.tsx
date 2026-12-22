'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Volume2, VolumeX } from 'lucide-react'

const volume = 0.4
let meter: AnalyserNode | undefined
const samples = new Float32Array(1024)

// The sculpture follows the music after fades and changes in level.
export function audioLevel() {
  if (!meter || meter.context.state !== 'running') return 0
  meter.getFloatTimeDomainData(samples)
  let power = 0
  for (const sample of samples) power += sample * sample
  return Math.min(1, 10 * Math.sqrt(power / samples.length))
}

function createPlayer(fail: () => void) {
  const track = new Audio('/assets/audio/afterlight.mp3')
  track.loop = true
  const context = new AudioContext()
  const bus = context.createGain()
  const analyser = context.createAnalyser()
  analyser.fftSize = samples.length
  bus.gain.value = 0
  context.createMediaElementSource(track).connect(bus).connect(analyser).connect(context.destination)
  meter = analyser
  let timer: number | undefined
  let version = 0
  let playing = false

  function fade(level: number, time: number) {
    bus.gain.setTargetAtTime(level, context.currentTime, time)
  }

  function update(active: boolean, quiet: boolean) {
    window.clearTimeout(timer)
    const wasPlaying = playing
    playing = active && !document.hidden
    if (playing !== wasPlaying) ++version
    if (!playing) {
      fade(0, 0.035)
      const pause = () => {
        track.pause()
        void context.suspend()
      }
      if (document.hidden) pause()
      else timer = window.setTimeout(pause, 300)
      return
    }
    fade(quiet ? 0.015 : volume, quiet ? 0.01 : wasPlaying ? 0.45 : 0.16)
    if (!wasPlaying) {
      const current = version
      // Both calls must run inside the original gesture on touch devices.
      void Promise.all([context.resume(), track.play()]).catch(() => {
        if (current === version) fail()
      })
    }
  }
  track.onerror = fail
  return {
    update,
    close() {
      ++version
      window.clearTimeout(timer)
      track.onerror = null
      track.pause()
      track.removeAttribute('src')
      track.load()
      meter = undefined
      void context.close()
    },
  }
}

const Music = createContext({
  on: false,
  title: '',
  toggle: () => {},
  focus: (_active: boolean) => {},
})

export function MusicProvider({ children }: { children: ReactNode }) {
  const player = useRef<ReturnType<typeof createPlayer>>()
  const enabled = useRef(false)
  const [on, setOn] = useState(false)
  const [error, setError] = useState(false)
  const solo = useRef(0)

  const sync = useCallback(() => player.current?.update(enabled.current, solo.current > 0), [])
  const focus = useCallback(
    (active: boolean) => {
      solo.current += active ? 1 : -1
      sync()
    },
    [sync],
  )

  useEffect(() => {
    document.addEventListener('visibilitychange', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      player.current?.close()
      player.current = undefined
    }
  }, [sync])

  function fail() {
    player.current?.close()
    player.current = undefined
    enabled.current = false
    setOn(false)
    setError(true)
  }

  function toggle() {
    try {
      player.current ??= createPlayer(fail)
      enabled.current = !enabled.current
      setOn(enabled.current)
      setError(false)
      sync()
    } catch {
      fail()
    }
  }

  const title = error
    ? 'Audio unavailable · Retry'
    : on
      ? 'Pause Afterlight'
      : 'Play Afterlight · Original score'
  return <Music.Provider value={{ on, title, toggle, focus }}>{children}</Music.Provider>
}

// Make room for the instruments in the interactive exhibits.
export function useMusicFocus(active: boolean) {
  const { focus } = useContext(Music)
  useEffect(() => {
    if (!active) return
    focus(true)
    return () => focus(false)
  }, [active, focus])
}

export function MusicButton({ className, children }: { className: string; children?: ReactNode }) {
  const { on, title, toggle } = useContext(Music)
  return (
    <button
      className={className}
      aria-label={children ? 'Sound' : 'Ambient sound'}
      title={title}
      aria-pressed={on}
      onClick={toggle}
    >
      {children ?? (on ? <Volume2 /> : <VolumeX />)}
    </button>
  )
}
