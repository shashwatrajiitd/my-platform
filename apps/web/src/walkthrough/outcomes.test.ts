import { it, expect } from 'vitest'
import { demo, run } from './simulation'
import { improve, landmarks, provenance } from './outcomes'
import { timeline, snapshot } from './timeline'
it('keeps every causal link including rejection and repair while reversing the shot', () => {
  const seed = 64185
  const a = demo(seed, [], 5)
  const d = demo(seed, [...a.decisions, { prompt: 'gate-1-1', value: 'counts' }])
  const v = timeline(d)
  expect(v.filter((x) => x.chapter === 8).length).toBe(4)
  const all = provenance(d)
  expect(all.some((e) => e.kind === 'rejected')).toBe(true)
  expect(landmarks(d).map((e) => e.kind)).toEqual([
    'approved',
    'approved',
    'approved',
    'failed',
    'answered',
    'drafted',
    'signed',
  ])
  const earlier = run(seed, a.decisions)
  expect(provenance(earlier)).toEqual([])
  for (const visit of [...v, ...v.reverse()])
    for (const p of [0, 0.3, 0.74]) {
      const frame = snapshot(d, visit, p)
      expect(frame.events).toEqual(d.events.slice(0, frame.events.length))
    }
})
it('refuses to train before approval and runs the same model and definition for all eight votes', () => {
  const a = demo(1, [
    { prompt: 'sign', value: 'sign' },
    { prompt: 'revenue', value: 'gross' },
    { prompt: 'brd', value: 'approve' },
    { prompt: 'configure', value: 'model' },
  ])
  expect(improve(1, a, [true, null, true])).toBeUndefined()
  for (let n = 0; n < 8; n++) {
    const b = improve(1, a, [!!(n & 1), !!(n & 2), !!(n & 4)])!
    expect(b.result).toBe(a.result)
    expect(b.decisions.find((e) => e.prompt === 'configure')?.value).toBe('model')
    expect(b.events.some((e) => e.kind === 'failed')).toBe(!(n & 1))
    expect(b.events.some((e) => e.kind === 'brief')).toBe(!!(n & 2))
    expect(b.events.some((e) => e.kind === 'recalled')).toBe(!!(n & 4))
  }
})
