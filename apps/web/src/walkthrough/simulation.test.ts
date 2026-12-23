import { expect, it } from 'vitest'
import type { Beat, Decision, Policy, Run } from './schema'
import { demo, figures, run } from './simulation'

const choice = (prompt: string, value: string): Decision => ({ prompt, value })
const seeds = [0, 1, 17, 0x7fffffff, 0xffffffff]
const path = demo(17, []).decisions
const until = (prompt: string) =>
  path.slice(
    0,
    path.findIndex((d) => d.prompt === prompt),
  )
const select = (state: Run, kind: string) => state.events.filter((e) => e.kind === kind)

it('stops at each unanswered prompt, including publish, with an exact replayable event prefix', () => {
  expect(path.map((d) => d.prompt)).toEqual([
    'sign',
    'revenue',
    'brd',
    'configure',
    'start',
    'gate-1-1',
    'gate-2-1',
    'gate-3-1',
    'publish',
  ])
  for (const seed of seeds) {
    const full = demo(seed, [])
    expect(full.result).toBe(2347200)
    expect(run(seed, path)).toEqual(full)
    for (let i = path.length - 1; i >= 0; i--) {
      const start = path.slice(0, i)
      const pending = run(seed, start)
      expect(pending.waiting?.id).toBe(path[i].prompt)
      expect(pending.decisions).toEqual(start)
      expect(pending.result).toBeUndefined()
      expect(pending.events).toEqual(full.events.slice(0, pending.events.length))
      expect(select(pending, 'published')).toHaveLength(0)
    }
  }
  expect(new Set(seeds.map((seed) => run(seed, path).ticks)).size).toBeGreaterThan(1)
  expect(demo(17, [], 4).waiting?.id).toBe('start')
  expect(demo(17, [], 7).waiting?.id).toBe('gate-1-1')
  expect(demo(17, [], 8).waiting?.id).toBe('publish')
})

it('respects task dependencies, serializes each worker and actually dispatches independent jobs in parallel', () => {
  for (const seed of seeds) {
    const { events } = demo(seed, [])
    const past = new Map<string, Beat>()
    const active = new Map<string, Beat>()
    let maxWorkers = 0
    let previous = -1
    for (const e of events) {
      expect(past.has(e.id)).toBe(false)
      expect(Number.isInteger(e.tick)).toBe(true)
      expect(e.tick).toBeGreaterThanOrEqual(previous)
      expect(e.causes.every((c) => past.has(c))).toBe(true)
      if (e.kind === 'started') {
        expect(active.has(e.actor)).toBe(false)
        expect(past.get(e.causes[0])).toMatchObject({ kind: 'queued', task: e.task })
        const dependencies = e.causes.slice(1).map((c) => past.get(c))
        expect(dependencies.every((d) => d?.kind === 'done')).toBe(true)
        if (e.task === 'swarm-1-1-join') {
          expect(dependencies.map((d) => d?.task)).toEqual(['swarm-1-1-rules', 'swarm-1-1-returns'])
        }
        if (e.task?.endsWith('-build')) {
          expect(dependencies.map((d) => d?.task?.split('-').pop())).toEqual(['load', 'plan'])
        }
        active.set(e.actor, e)
        if (e.chapter === 5) maxWorkers = Math.max(maxWorkers, active.size)
      }
      if (e.kind === 'done') {
        const start = active.get(e.actor)
        expect(start?.task).toBe(e.task)
        expect(e.causes).toEqual([start?.id])
        expect(start?.tick).toBeLessThan(e.tick)
        active.delete(e.actor)
      }
      previous = e.tick
      past.set(e.id, e)
    }
    expect(maxWorkers).toBeGreaterThanOrEqual(2)
    expect(active.size).toBe(0)
  }
})

it('traces a delivery back to every approval, the failed silver check, the answer, BRD and SOW', () => {
  const state = run(17, path)
  const graph = new Map(state.events.map((e) => [e.id, e]))
  const root = state.events[state.events.length - 1]
  expect(root.kind).toBe('accepted')
  const history = new Set<Beat>()
  function visit(e: Beat) {
    if (history.has(e)) return
    history.add(e)
    for (const id of e.causes) visit(graph.get(id)!)
  }
  visit(root)
  expect(history.size).toBe(state.events.length)
  expect(select(state, 'approved').map((e) => e.layer)).toEqual([0, 1, 2, 3])
  expect(select(state, 'failed')[0]).toMatchObject({ layer: 2, text: expect.stringContaining('12,462') })
  expect(select(state, 'answered')).toHaveLength(1)
  expect(select(state, 'signed')).toHaveLength(1)
})

it('rejects missing, unknown, reordered, repeated and forged choices without granting approval', () => {
  for (const key of path.map((d) => d.prompt)) {
    const prefix = until(key)
    const expected = run(1, prefix)
    for (const invalid of [
      choice(key, 'fake'),
      choice('gate-9-2', 'approve'),
      choice('corrupt-1-1', 'arbitrary'),
    ]) {
      const forged = [...prefix, invalid, ...path.slice(prefix.length)]
      expect(run(1, forged)).toEqual(expected)
      expect(demo(1, forged)).toEqual(expected)
    }
    if (prefix.length) expect(run(1, [...prefix, prefix[prefix.length - 1], ...path])).toEqual(expected)
  }
})

it.each([1, 2, 3])(
  'requires new validation and explicit approval after every rejection in layer %i',
  (layer) => {
    const gate = (attempt: number) => 'gate-' + layer + '-' + attempt
    const prefix = until(gate(1))
    const rejected = [...prefix, choice(gate(1), 'counts'), choice(gate(2), 'lineage')]
    const blocked = run(3, rejected)
    expect(blocked.waiting?.id).toBe(gate(3))
    expect(select(blocked, 'rejected').map((e) => e.attempt)).toEqual([1, 2])
    expect(
      select(blocked, 'passed')
        .filter((e) => e.layer === layer)
        .map((e) => e.attempt),
    ).toEqual([1, 2, 3])
    expect(select(blocked, 'started').map((e) => e.task)).toEqual(
      expect.arrayContaining(['build-' + layer + '-2-counts', 'build-' + layer + '-3-lineage']),
    )
    expect(blocked.events.some((e) => e.layer > layer || e.chapter === 9)).toBe(false)
    expect(run(3, [...rejected, choice(gate(1), 'approve')])).toEqual(blocked)
    const finished = demo(3, rejected)
    expect(
      select(finished, 'approved')
        .filter((e) => e.layer === layer)
        .map((e) => e.attempt),
    ).toEqual([3])
    expect(finished.result).toBe(figures.net)
  },
)

it.each(['builder', 'reader', 'validator'])(
  'reassigns %s tasks before work starts, in either intervention order',
  (worker) => {
    for (const layer of [1, 2, 3]) {
      for (const defect of ['date', 'duplicate']) {
        const key = layer + '-1'
        const reroute = choice('reroute-' + key, worker)
        const corrupt = choice('corrupt-' + key, defect)
        for (const actions of [
          [reroute, corrupt],
          [corrupt, reroute],
        ]) {
          const input = [...until('gate-' + key), ...actions]
          const state = run(17, input)
          expect(state.waiting?.id).toBe('gate-' + key)
          const started = select(state, 'started').filter((e) => e.layer === layer)
          expect(started.some((e) => e.actor === 'Reserve')).toBe(true)
          expect(started.some((e) => e.actor.toLowerCase() === worker)).toBe(false)
          expect(select(state, 'failed').find((e) => e.layer === layer)?.text).toContain(
            defect === 'date' ? 'Invalid day' : 'Duplicate',
          )
          expect(select(state, 'passed').some((e) => e.layer === layer)).toBe(true)
          expect(run(17, [...input, reroute, choice('gate-' + key, 'approve')])).toEqual(state)
          const finished = demo(17, input)
          expect(finished.result).toBe(figures.net)
          expect(run(17, finished.decisions)).toEqual(finished)
        }
      }
    }
  },
)

it('changes real work for a model swap, a new validator and a client answer', () => {
  const config = (value: string) => demo(12, [...until('configure'), choice('configure', value)])
  const standard = config('apply')
  expect(config('model').ticks).toBeLessThan(standard.ticks)
  const extra = select(config('validator'), 'started').filter((e) => e.task?.endsWith('-credits'))
  expect(extra.map((e) => e.layer)).toEqual([1, 2, 2, 3])
  const consult = demo(12, [...until('revenue'), choice('revenue', 'client')])
  expect(select(consult, 'answered')[0].actor).toBe('Atlas')
  expect(consult.result).toBe(figures.net)
  expect(consult.ticks).toBeGreaterThan(standard.ticks)
  expect(figures).toEqual({ orders: 2418600, billing: 2361900, net: 2347200 })
})

it.each(Array.from({ length: 8 }, (_, mask) => mask))(
  'reruns the same defect with approved proposal mask %i',
  (mask) => {
    for (const seed of seeds) {
      for (const definition of ['net', 'gross'] as const) {
        const policy: Policy = {
          definition,
          preflight: !!(mask & 1),
          brief: !!(mask & 2),
          memory: !!(mask & 4),
        }
        const input = [...until('revenue'), choice('revenue', definition)]
        const first = demo(seed, input)
        const next = demo(seed, [], 9, policy)
        expect(next.result).toBe(definition === 'net' ? figures.net : figures.orders)
        expect(select(next, 'failed').map((e) => e.layer)).toEqual(policy.preflight ? [] : [2])
        expect(select(next, 'preflight').map((e) => e.layer)).toEqual(policy.preflight ? [2] : [])
        expect(select(next, 'started').filter((e) => e.task?.startsWith('notes-'))).toHaveLength(
          policy.brief ? 0 : 3,
        )
        expect(next.decisions.some((d) => d.prompt === 'revenue')).toBe(!policy.memory)
        expect(select(next, 'recalled')).toHaveLength(policy.memory ? 1 : 0)
        expect(run(seed, next.decisions, policy)).toEqual(next)
        if (mask === 0) expect(next).toEqual(first)
        else expect(next.ticks).toBeLessThan(first.ticks)
        expect(select(next, 'approved').map((e) => e.layer)).toEqual([0, 1, 2, 3])
      }
    }
  },
)

it('keeps the approved preflight narrow and checks injected faults again on each new attempt', () => {
  const policy: Policy = { preflight: true, memory: false, brief: true }
  const before = demo(21, [...until('configure'), choice('configure', 'validator')], 7, policy)
  const first = [...before.decisions, choice('gate-1-1', 'approve'), choice('corrupt-2-1', 'date')]
  const second = [
    ...first,
    choice('gate-2-1', 'lineage'),
    choice('reroute-2-2', 'validator'),
    choice('corrupt-2-2', 'duplicate'),
  ]
  const state = run(21, second, policy)
  expect(state.waiting?.id).toBe('gate-2-2')
  expect(select(state, 'failed').map((e) => e.actor)).toEqual(['Validator', 'Reserve'])
  expect(select(state, 'failed')[0].text).toContain('Credit dates do not match')
  expect(select(state, 'failed')[1].text).toContain('Duplicate batch')
  expect(select(state, 'repaired')).toHaveLength(2)
  expect(select(state, 'preflight')).toHaveLength(1)
  const finished = demo(21, second, 9, policy)
  expect(finished.result).toBe(figures.net)
  expect(select(finished, 'passed').at(-1)?.actor).toBe('Validator')
})

it('never mutates input or leaks a corrected record, reroute or revenue choice into the next client run', () => {
  const fresh = demo(0, [])
  const prior = [...until('gate-1-1'), choice('corrupt-1-1', 'date'), choice('reroute-1-1', 'reader')]
  prior.forEach(Object.freeze)
  Object.freeze(prior)
  const changed = demo(0, prior)
  expect(select(changed, 'failed')).toHaveLength(2)
  changed.events[0].text = 'edited'
  changed.decisions[0].value = 'edited'
  expect(demo(0, [])).toEqual(fresh)
  expect(prior[0].value).toBe('sign')
})

it('exposes immutable source comparisons for the actual mismatch, repair and independent recheck', () => {
  const run = demo(64185, [
    ...until('gate-1-1'),
    choice('gate-1-1', 'approve'),
    choice('corrupt-2-1', 'date'),
  ])
  const checks = run.events.filter((e) => e.layer === 2 && e.checks)
  expect(checks.map((e) => e.kind)).toEqual(['failed', 'repaired', 'passed'])
  expect(checks[0].checks?.map((row) => row.output)).toEqual([6172, 6290, 0])
  expect(checks[0].checks?.[0]).toMatchObject({ day: 32, sourceDay: 1 })
  for (const check of checks.slice(1)) {
    expect(check.checks?.every((row) => row.day === row.sourceDay && row.output === row.source)).toBe(true)
    expect(check.checks?.[2].output).toBe(18)
  }
})
