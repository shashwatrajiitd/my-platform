import type { Beat, Run } from './schema'
import type { Live } from './contract'

export type Visit = {
  chapter: number
  layer: number
  attempt: number
  id: string
  events: Beat[]
  start: number
}
export function timeline(run: Run): Visit[] {
  const visits: Visit[] = []
  function add(chapter: number, layer = 0, attempt = 1, start = 0, end = run.events.length) {
    const events = run.events.slice(start, end).filter((e) => e.chapter === chapter)
    const at = events.length ? run.events.indexOf(events[0]) : start
    visits.push({ chapter, layer, attempt, id: [chapter, layer, attempt].join('-'), events, start: at })
  }
  for (let i = 1; i <= 5; i++) add(i)
  // Each human return is another physical pass down the hall. Both historical
  // and current gates stay on the rail, so reversing never rewrites history.
  let first = run.events.findIndex((e) => e.chapter === 6)
  if (first < 0) first = run.events.length
  for (let i = 1; i <= 3; i++) {
    let a = 1
    for (;;) {
      const end = run.events.findIndex(
        (e, j) => j >= first && e.chapter === 8 && ['approved', 'rejected'].includes(e.kind),
      )
      const until = end < 0 ? run.events.length : end + 1
      const batch = run.events.slice(first, until)
      const validation = batch.findIndex((e) => e.chapter === 7)
      const gate = batch.findIndex((e) => e.chapter === 8)
      add(6, i, a, first, validation === -1 ? until : first + validation)
      add(7, i, a, first, until)
      // Validation includes any intervening return to the builder.
      if (validation !== -1)
        visits[visits.length - 1].events = batch.slice(validation, gate < 0 ? undefined : gate)
      add(8, i, a, first, until)
      if (end < 0) {
        first = run.events.length
        break
      }
      first = end + 1
      if (run.events[end].kind === 'approved') break
      a++
    }
  }
  for (let i = 9; i <= 12; i++) add(i)
  return visits
}
export function snapshot(run: Run, visit: Visit, p: number, focus?: string): Live {
  const { chapter, events, start } = visit
  const visible = chapter >= 10 ? run.events : run.events.slice(0, start)
  const local = events.filter(
    (e) =>
      e.tick <=
      (events[0]?.tick || 0) +
        Math.max(0, Math.min(1, p / 0.62)) * ((events.at(-1)?.tick || 0) - (events[0]?.tick || 0)),
  )
  const prefix = chapter >= 10 ? visible : [...visible, ...local]
  const last = local.at(-1)
  return {
    events: prefix,
    tick: prefix.at(-1)?.tick || 0,
    focus,
    waiting: last?.kind === 'waiting',
    approved: last?.kind === 'approved',
    rejected: last?.kind === 'rejected',
  }
}
export const gateId = (v: Visit) => 'gate-' + v.layer + '-' + v.attempt
