import { run } from './simulation'
import { timeline } from './timeline'
import type { Decision } from './schema'
import type { Vote } from './outcomes'

export const seed = 64185
export function encode(choices: Decision[], votes: Vote[], at: number) {
  // Fragments stay in the browser. Only enumerated decisions are transferable.
  return (
    '#v1/' +
    seed +
    '/' +
    Math.round(at * 1000) +
    '/' +
    votes.map((v) => (v === null ? '-' : Number(v))).join('') +
    '/' +
    choices.map((d) => d.prompt + '.' + d.value).join(',')
  )
}
export function decode(hash: string) {
  if (hash.length > 8000) return
  const [version, key, t, mask, log, ...extra] = hash.split('/')
  if (
    version !== '#v1' ||
    key !== String(seed) ||
    extra.length ||
    !/^\d{1,6}$/.test(t) ||
    !/^[10-]{3}$/.test(mask) ||
    log === undefined ||
    !/^[a-z0-9.,-]*$/.test(log)
  )
    return
  const choices: Decision[] = []
  for (const entry of log ? log.split(',') : []) {
    const [prompt, value, more] = entry.split('.')
    if (!prompt || !value || more !== undefined) return
    choices.push({ prompt, value })
  }
  const replay = run(seed, choices)
  const at = Number(t) / 1000
  if (
    replay.decisions.length !== choices.length ||
    at >= timeline(replay).length ||
    (!replay.result && mask !== '---')
  )
    return
  return { choices, votes: mask.split('').map((v) => (v === '-' ? null : v === '1')), at }
}
