import { expect, it } from 'vitest'
import { decode, encode, seed } from './replay'
import { demo, run } from './simulation'
it('round trips a rejected layer through an enumeration-only fragment', () => {
  const before = demo(seed, [], 7)
  const all = demo(seed, [...before.decisions, { prompt: 'gate-1-1', value: 'lineage' }])
  const state = decode(encode(all.decisions, [true, false, true], 8.56))!
  expect(run(seed, state.choices)).toEqual(all)
  expect(state.votes).toEqual([true, false, true])
  expect(state.at).toBe(8.56)
})
it('rejects unknown choices, malformed data and forged approvals', () => {
  for (const hash of [
    '#v1',
    '',
    '#v1/64185/2/111/',
    '#v1/64185/2/---/gate-3-1.approve',
    '#v1/64185/2/---/sign.sign,call.hello',
    '#v1/64185/99999/---/sign.sign',
    '#v1/64185/2/---/sign.sign.',
    '#v1/64185/2/---/<script>',
  ])
    expect(decode(hash)).toBeUndefined()
})
