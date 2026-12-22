import { describe, expect, it } from 'vitest'
import { waveform, samples, response, defaultBinary, solarTime } from './rippleSignal'
import { bodies, cosmology, gravityStep, timeLabel } from './cosmosModel'

describe('binary inspiral, merger and detector', () => {
  const signal = waveform(defaultBinary)
  it('starts at twice the circular orbital frequency and chirps upwards', () => {
    const start = signal.frame(0)
    expect(start.hz).toBeCloseTo(1 / (Math.PI * 65 * solarTime * 12 ** 1.5), 9)
    expect(signal.frame(0.45).hz).toBeGreaterThan(start.hz)
    expect(signal.frame(0.67).radius).toBeLessThan(start.radius)
    expect(signal.chirpMass).toBeCloseTo(28.096, 1)
  })
  it('matches phase and frequency at the model transitions', () => {
    for (const t of [signal.inspiral, signal.peakTime]) {
      const h = signal.at(t)
      expect(signal.at(t - 1e-10).phase).toBeCloseTo(h.phase, 5)
      expect(signal.at(t - 1e-10).hz).toBeCloseTo(h.hz, 4)
    }
    expect(signal.at(signal.peakTime + signal.decay).envelope).toBeCloseTo(1 / Math.E, 8)
  })
  it('maps slowed visuals to physical sound time in both directions', () => {
    for (const p of [0, 0.3, 0.73, 0.78, 0.81, 0.95, 1])
      expect(signal.timeToMovie(signal.movieToTime(p))).toBeCloseTo(p, 10)
    const pcm = samples(signal, 44100, false)
    expect(pcm.length).toEqual(Math.ceil(signal.duration * 44100))
    expect(pcm.every((x) => Math.abs(x) <= 0.5)).toBe(true)
    expect(pcm.some((x) => x > 0.2)).toBe(true)
  })
  it('exchanges sensitivity after a 45 degree turn', () => {
    const h = { plus: 1, cross: 1 }
    expect(response(h, 0, false)).toBe(1)
    expect(response(h, 0, true)).toBe(0)
    expect(response(h, 45, false)).toBeCloseTo(0, 9)
    expect(response(h, 45, true)).toBeCloseTo(1, 9)
  })
})

describe('matter and expansion', () => {
  it('sets a = 1 today in alternative flat histories', () => {
    for (const m of [0.15, 0.315, 1]) {
      const model = cosmology(67.4, m)
      expect(model.scale(model.age)).toBeCloseTo(1, 9)
      expect(model.scale(model.time(8))).toBeGreaterThan(1)
    }
    expect(cosmology(67.4, 0.315).age).toBeCloseTo(13.8, 1)
  })
  it('conserves pairwise momentum and keeps coincident masses finite', () => {
    const state = new Float32Array([-1, 0, 0, 2, 0, 0, 0, 0, 1, 0, 0, 3, 0, 0, 0, 0])
    const result = state.slice()
    gravityStep(state, result, 0.01, 1)
    expect(result[4]).toBeGreaterThan(0)
    expect(result[4] * 2 + result[12] * 3).toBeCloseTo(0, 8)
    state[8] = -1
    gravityStep(state, result, 0.01, 1)
    expect(result.every(Number.isFinite)).toBe(true)
  })
  it('advances the full two-disk population', () => {
    const state = bodies(),
      result = state.slice()
    gravityStep(state, result, 0.004, 1)
    expect(result.every(Number.isFinite)).toBe(true)
    expect(result[0]).not.toBe(state[0])
  })
})

it('formats intermediate ages and the last scattering epoch without rounding to zero', () => {
  const model = cosmology(67.4, 0.315)
  expect(timeLabel(model.time(0))).toBe('4 days')
  expect(timeLabel(4e-8)).toBe('40 years')
  expect(timeLabel(model.time(2))).toBe('380,000 years')
  expect(timeLabel(model.time(7))).toBe('13.8 billion years')
})
