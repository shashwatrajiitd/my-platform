import type { Frame } from './contract'
import type { Beat } from './schema'

// A D pentatonic voicing. The voice follows its worker across jobs and scenes.
const root = 146.832
const pitches: Record<string, number> = {
  Orchestrator: root,
  Reader: 220,
  Builder: 185,
  Validator: 246.94,
  Analyst: 329.63,
  Intake: 293.66,
  Reserve: 369.99,
  'Date validator': 440,
  Atlas: 196,
  You: 293.66,
  'Context Layer': 440,
  Configurator: 220,
}
const position: Record<string, number> = {
  Reader: -0.59,
  Builder: 0.59,
  Validator: -0.36,
  Reserve: 0.38,
  Analyst: -0.25,
  Intake: 0.22,
}

type Voice = { oscillator: OscillatorNode; gain: GainNode; pan: StereoPannerNode }

// Construct only from the explicit sound control. Importing this file is silent.
export function createScore() {
  const context = new AudioContext()
  void context.resume().catch(() => {})
  const bus = context.createGain()
  const meter = context.createAnalyser()
  meter.fftSize = 1024
  const samples = new Float32Array(meter.fftSize)
  const limiter = context.createDynamicsCompressor()
  limiter.threshold.value = -17
  limiter.knee.value = 12
  limiter.ratio.value = 5
  limiter.attack.value = 0.006
  limiter.release.value = 0.24
  limiter.connect(bus).connect(meter).connect(context.destination)
  const voices = new Set<Voice>()
  const working = new Map<string, Voice>()
  const wave = (partials: number[]) =>
    context.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials))
  const felt = wave([0, 1, 0.22, 0.085, 0.024, 0.012])
  const reed = wave([0, 1, 0.035, 0.115, 0.02, 0.014])
  // Two moving formants suggest the rhythm of speech on the call. No recording.
  const vowels = [
    [345, 940],
    [660, 1160],
    [470, 1840],
  ].map(([a, b]) =>
    wave(
      Array.from({ length: 21 }, (_, n) => {
        if (n === 0) return 0
        const hz = n * root
        return 0.61 / n + Math.exp(-(((hz - a) / 126) ** 2)) + 0.46 * Math.exp(-(((hz - b) / 198) ** 2))
      }),
    ),
  )
  let disposed = false,
    quiet = true,
    envelope = 0
  let previousChapter = 0,
    previousLayer = 0,
    previousP = 0
  let previousEvents: readonly Beat[] = []
  let memory = -1,
    raceTime = -1,
    lastRing = -1,
    trace = 0

  function release(voice: Voice) {
    voice.oscillator.onended = null
    voice.oscillator.disconnect()
    voice.gain.disconnect()
    voice.pan.disconnect()
    voices.delete(voice)
  }
  function clear() {
    for (const voice of voices) {
      voice.oscillator.stop()
      release(voice)
    }
    working.clear()
    memory = raceTime = lastRing = -1
    envelope = 0
  }
  function tone(
    hz: number,
    volume: number,
    duration: number,
    delay = 0,
    pan = 0,
    attack = 0.019,
    timbre: PeriodicWave | null = felt,
    glide = 1,
  ) {
    if (voices.size >= 48) return
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const space = context.createStereoPanner()
    const voice = { oscillator, gain, pan: space }
    const start = context.currentTime + delay
    if (timbre) oscillator.setPeriodicWave(timbre)
    oscillator.frequency.setValueAtTime(hz * glide, start)
    oscillator.frequency.exponentialRampToValueAtTime(hz, start + 0.096)
    space.pan.value = pan
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + attack)
    oscillator.connect(gain).connect(space).connect(limiter)
    oscillator.onended = () => release(voice)
    voices.add(voice)
    oscillator.start(start)
    if (duration > 0) {
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
      oscillator.stop(start + duration + 0.02)
    }
    return voice
  }
  function rest(id: string) {
    const voice = working.get(id)
    if (!voice) return
    const t = context.currentTime
    const g = voice.gain.gain
    const now = g.value
    g.cancelScheduledValues(t)
    g.setValueAtTime(now, t)
    g.linearRampToValueAtTime(0, t + 0.18)
    voice.oscillator.stop(t + 0.19)
    working.delete(id)
  }
  function verdictTone(layer: number, broken: boolean, force = 1) {
    const now = context.currentTime
    if (now - lastRing < 0.085) return
    lastRing = now
    const hz = [root, 185, 220, 293.66][layer] ?? 220
    tone(hz, 0.072 * force, 2.2, 0, -0.22, 0.105, reed)
    tone(hz * (broken ? 0.944 : 1.5), 0.061 * force, 1.7, 0.12, 0.22, 0.125, felt)
  }
  function phrase(hz: number, speed = 1) {
    ;[1, 1.5, 2.24].forEach((ratio, i) => {
      tone(hz * ratio, 0.074 / (1 + i * 0.32), 1.36 * speed, i * 0.112 * speed, (i - 1) * 0.35, 0.033)
    })
  }
  function event(e: Beat) {
    const hz = pitches[e.actor] ?? root
    const pan = position[e.actor] ?? 0
    if (e.kind === 'started' && e.task) {
      const voice = tone(hz, 0.034, 0, 0, pan, 0.15, reed)
      if (voice) working.set(e.task, voice)
      if (e.task.startsWith('intake-') && e.task.endsWith('-call')) {
        ;[0, 0.15, 0.31, 0.62, 0.81].forEach((delay, i) => {
          tone(root * [1, 1.1, 1.22, 1.12, 0.91][i], 0.106, 0.26, delay, pan, 0.034, vowels[i % 3], 1.08)
        })
      }
    } else if (e.kind === 'done' && e.task) {
      rest(e.task)
      tone(hz * 2, 0.052, 1.14, 0, pan, 0.012)
    } else if (e.kind === 'failed' || e.kind === 'passed') {
      verdictTone(e.layer, e.kind === 'failed')
    } else if (e.kind === 'repaired' || e.kind === 'learned') {
      tone(hz, 0.066, 2.5, 0, pan, 0.15, reed, 0.75)
    } else if (
      ['handoff', 'launched', 'signed', 'accepted', 'answered', 'configured', 'rerouted'].includes(e.kind)
    ) {
      phrase(hz)
    }
  }

  function update(chapter: number, frame: Frame) {
    if (disposed) return
    const { live, p, layer } = frame
    const events = live?.events ?? []
    const changed = chapter !== previousChapter || layer !== previousLayer
    const rewind = !changed && (p < previousP - 0.0001 || events.length < previousEvents.length)
    const prefix = previousEvents.at(-1)
    const replaced = !!prefix && events[previousEvents.length - 1]
    const branch =
      replaced &&
      (replaced.id !== prefix.id ||
        replaced.tick !== prefix.tick ||
        replaced.kind !== prefix.kind ||
        replaced.actor !== prefix.actor ||
        replaced.text !== prefix.text)
    const silent = chapter === 8 && (!live?.approved || live.waiting || live.rejected)
    const entering = changed || !!branch || quiet !== silent
    if (entering || rewind) {
      clear()
      quiet = silent
      bus.gain.setValueAtTime(silent ? 0 : 0.86, context.currentTime)
    }
    const first = entering
      ? events.findIndex((e) => e.chapter === chapter && (!layer || e.layer === layer))
      : previousEvents.length
    previousChapter = chapter
    previousLayer = layer
    previousP = p
    previousEvents = events
    if (silent || rewind) return

    if (chapter === 8) {
      if (entering) {
        phrase(root, 1.48)
        tone(185, 0.046, 2.9, 0.26, -0.23, 0.15)
        tone(293.66, 0.052, 3.6, 0.38, 0.33, 0.28)
      }
      return
    }
    if (entering) {
      tone(root / 2, 0.074, 6, 0, -0.2, 0.37, reed)
      tone(chapter === 10 ? 110 : 220.39, 0.039, 5, 0.18, 0.33, 0.65)
    }
    if (chapter === 10) {
      // Read the actual work backwards. A skipped passage never emits a burst.
      const j = Math.floor(Math.min(1, p / 0.74) * 8)
      if (j !== memory) {
        memory = j
        const history = events.filter((e) =>
          ['done', 'answered', 'approved', 'failed', 'repaired'].includes(e.kind),
        )
        const note = history[Math.round((1 - j / 8) * (history.length - 1))]
        if (note) tone(pitches[note.actor] ?? root, 0.085, 3.4, 0, position[note.actor], 0.32, felt, 1.06)
      }
    } else if (chapter === 11 && live?.race) {
      const { first: original, second } = live.race
      const tick = Math.min(1, p / 0.74) * Math.max(original.ticks, second.ticks)
      for (const e of second.events) {
        if (e.tick > tick || e.tick <= Math.max(raceTime, tick - 6)) continue
        if (e.kind === 'failed') verdictTone(e.layer, true, 0.46)
        if (['preflight', 'approved', 'accepted'].includes(e.kind)) tone(293.66, 0.073, 1.5)
      }
      raceTime = tick
    } else if (chapter < 10) {
      const verdict =
        chapter === 7
          ? [...events]
              .reverse()
              .find((e) => e.layer === layer && ['failed', 'passed', 'repaired'].includes(e.kind))
          : undefined
      for (let i = Math.max(0, first); i < events.length; i++) {
        const e = events[i]
        if (e.chapter !== chapter && !(chapter === 7 && e.kind === 'repaired')) continue
        if (layer && e.layer !== layer) continue
        if (entering && e.attempt !== events.at(-1)?.attempt) continue
        if (entering && chapter === 7 && e !== verdict) continue
        event(e)
      }
      if (chapter === 9 && live?.trace && live.trace > trace) {
        tone(440 * 2 ** -live.trace, 0.074, 2.1, 0, 0, 0.062)
      }
      trace = live?.trace ?? 0
    }
  }

  function level() {
    if (disposed || quiet || context.state !== 'running') return 0
    meter.getFloatTimeDomainData(samples)
    let sum = 0
    for (const x of samples) sum += x * x
    envelope = Math.min(1, Math.max(envelope * 0.86, Math.sqrt(sum / samples.length) * 11))
    return envelope
  }

  return {
    update,
    level,
    dispose() {
      if (disposed) return
      disposed = true
      clear()
      limiter.disconnect()
      bus.disconnect()
      meter.disconnect()
      void context.close().catch(() => {})
    },
  }
}
