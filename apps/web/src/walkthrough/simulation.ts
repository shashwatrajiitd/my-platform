import type { Beat, Decision, Policy, Prompt, Run } from './schema'

type Job = {
  key: string
  actor: string
  text: string
  after?: string[]
  duration?: number
}

const layers = ['Raw', 'Bronze', 'Silver', 'Gold']
const defaults: Policy = { preflight: false, brief: false, memory: false }

// Fictional order batches for the reporting month. The legacy export puts the
// late orders in a separate partition and posts some credits a month later.
const orders = [
  { id: 'A', day: 1, count: 6172, gross: 1210000, returns: 56700 },
  { id: 'B', day: 15, count: 6290, gross: 1205000, returns: 14700 },
  { id: 'Late', day: 30, count: 18, gross: 3600, returns: 0 },
]
type Batch = (typeof orders)[number]
const sum = (rows: Batch[], field: 'count' | 'gross' | 'returns') => rows.reduce((n, b) => n + b[field], 0)
const count = (rows: Batch[]) => sum(rows, 'count')
const amount = (rows: Batch[], gross: boolean) => sum(rows, 'gross') - (gross ? 0 : sum(rows, 'returns'))
const number = (n: number) => n.toLocaleString('en-US')
const money = (n: number) => '$' + number(n)
export const figures = {
  orders: amount(orders, true),
  billing: amount(orders, true) - orders[0].returns,
  net: amount(orders, false),
}

// Keyed durations avoid a change in one branch shifting every later task.
function jitter(seed: number, task: string) {
  let n = seed >>> 0
  for (let i = 0; i < task.length; i++) n = Math.imul(n ^ task.charCodeAt(i), 16777619)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return (n >>> 0) % 4
}

export function run(seed: number, choices: Decision[], policy: Policy = defaults): Run {
  return schedule(seed, choices, policy, 0)
}

// The demonstrator is a source of decisions, never a bypass around a gate.
// Invalid input stops both modes at the first unexpected answer.
export function demo(seed: number, choices: Decision[], through = 9, policy: Policy = defaults): Run {
  return schedule(seed, choices, policy, through)
}

function schedule(seed: number, choices: Decision[], policy: Policy, through: number): Run {
  const events: Beat[] = []
  const decisions: Decision[] = []
  let waiting: Prompt | undefined
  let ticks = 0
  let chapter = 1
  let layer = 0
  let attempt = 1
  let removed = ''
  let model = false

  function snapshot(): Run {
    return { events, decisions, ticks, ...(waiting && { waiting }) }
  }

  function emit(kind: string, actor: string, text: string, causes?: string[], task?: string, id?: string) {
    const beat: Beat = {
      id: id ?? 'e' + events.length,
      tick: ticks,
      kind,
      actor,
      chapter,
      layer,
      attempt,
      text,
      causes: causes ?? (events.length ? [events[events.length - 1].id] : []),
      ...(task && { task }),
    }
    events.push(beat)
    return beat.id
  }

  function step(kind: string, actor: string, text: string, delay = 1) {
    ticks += delay
    return emit(kind, actor, text)
  }

  function ask(id: string, question: string, options: Prompt['options']) {
    ticks++
    emit('waiting', 'You', question, undefined, undefined, id)
    const next = choices[decisions.length]
    const value =
      decisions.length >= choices.length && chapter <= through
        ? options[0][0]
        : next?.prompt === id
          ? next.value
          : undefined
    if (!value || !options.some(([key]) => key === value)) {
      waiting = { id, chapter, layer, question, options }
      return undefined
    }
    decisions.push({ prompt: id, value })
    return value
  }

  // Dispatch ready work in declaration order. Each worker holds one slot.
  // Joins explicitly depend on every completion, even if two share a tick.
  function dispatch(group: string, jobs: Job[]) {
    const parent = step(
      'dispatch',
      'Orchestrator',
      'Route ' + jobs.length + (jobs.length === 1 ? ' task.' : ' tasks.'),
    )
    const worker = (job: Job) => (job.actor.toLowerCase() === removed ? 'Reserve' : job.actor)
    const pending = new Map<string, Job>()
    const done = new Map<string, string>()
    const queued = new Map<string, string>()
    const running = new Map<string, { due: number; job: Job; start: string }>()
    const task = (job: Job) => [group, layer, attempt, job.key].join('-')
    ticks++
    for (const job of jobs) {
      pending.set(job.key, job)
      queued.set(job.key, emit('queued', worker(job), job.text, [parent], task(job)))
    }
    while (pending.size || running.size) {
      ticks++
      for (const [actor, { due, job, start }] of running) {
        if (ticks < due) continue
        done.set(job.key, emit('done', actor, job.text, [start], task(job)))
        running.delete(actor)
      }
      for (const [key, job] of pending) {
        const actor = worker(job)
        const dependencies = job.after ?? []
        if (running.has(actor) || !dependencies.every((k) => done.has(k))) continue
        const causes = [queued.get(key)!, ...dependencies.map((k) => done.get(k)!)]
        const start = emit('started', actor, job.text, causes, task(job))
        const duration =
          (job.duration ?? 4) + jitter(seed, task(job)) - (model && job.actor === 'Builder' ? 2 : 0)
        running.set(actor, { due: ticks + duration, job, start })
        pending.delete(key)
      }
      if (!running.size && pending.size) throw new Error('Unresolved dependency in ' + group)
    }
    ticks++
    emit('handoff', 'Orchestrator', 'Evidence returned to the Context Layer.', [...done.values()])
  }

  if (!ask('sign', 'Open the Atlas project?', [['sign', 'Sign the SOW']])) return snapshot()
  step('signed', 'Atlas', 'SOW §3 · Deliver one revenue figure for last month by Friday.')
  chapter = 2
  dispatch('intake', [
    { key: 'scope', actor: 'Intake', text: 'Read the signed scope and deadline.' },
    { key: 'call', actor: 'Analyst', text: 'Listen for finance’s definition of revenue.' },
    { key: 'chat', actor: 'Reader', text: 'Find the returns desk’s reconciliation notes.' },
    { key: 'orders', actor: 'Validator', text: 'Compare the three system totals.' },
  ])
  step(
    'learned',
    'Context Layer',
    'Orders ' +
      money(figures.orders) +
      ' · Billing ' +
      money(figures.billing) +
      ' · Returns desk ' +
      money(figures.net) +
      '.',
  )

  chapter = 3
  let gross = policy.definition === 'gross'
  if (policy.memory) {
    step(
      'recalled',
      'Context Layer',
      'Atlas already defined revenue as ' + (gross ? 'gross.' : 'net of returns.'),
    )
  } else {
    const options: Prompt['options'] = [
      ['net', 'Net of returns'],
      ['gross', 'Gross'],
    ]
    if (gross) options.reverse()
    options.push(['client', 'Ask Atlas'])
    const answer = ask('revenue', 'Revenue, gross or net of returns?', options)
    if (!answer) return snapshot()
    if (answer === 'client') {
      step('asked', 'You', 'Send the question to Atlas.')
      step('answered', 'Atlas', 'Use net revenue. Deduct every return.', 6)
    } else {
      step('answered', 'You', answer === 'gross' ? 'Use gross revenue.' : 'Deduct every return.', 4)
    }
    gross = answer === 'gross'
    step(
      'learned',
      'Context Layer',
      gross ? 'Keep the gross order value.' : 'Include late credits in returns.',
    )
  }
  const definition = gross ? 'gross' : 'net of returns'
  step('drafted', 'Analyst', 'BRD §2 · Report last month’s revenue ' + definition + '.')
  if (!ask('brd', 'Approve the business requirements?', [['approve', 'Approve BRD']])) return snapshot()
  step('approved', 'You', 'BRD approved for Atlas.')
  step('drafted', 'Analyst', 'PRD §2 · Preserve every order and reconcile ' + definition + '.')

  chapter = 4
  const config = ask('configure', 'Apply the plan to the signed scope?', [
    ['apply', 'Apply template'],
    ['model', 'Switch model and apply'],
    ['validator', 'Add validator and apply'],
  ])
  if (!config) return snapshot()
  model = config === 'model'
  step(
    'configured',
    'Configurator',
    model
      ? 'A parallel matching model speeds up each Builder task.'
      : config === 'validator'
        ? 'Added an independent check for dates and returns.'
        : 'Installed a builder, an independent validator and three approval gates.',
  )

  chapter = 5
  if (!ask('start', 'Send the plan to the Orchestrator?', [['start', 'Start']])) return snapshot()
  step('launched', 'You', 'Start the fleet.')

  let rows = orders
  for (layer = 1; layer <= 3; layer++) {
    const name = layers[layer]
    attempt = 1
    let reason = ''
    for (;;) {
      chapter = layer === 1 && attempt === 1 ? 5 : 6
      const key = layer + '-' + attempt
      let corruption = ''
      removed = ''
      // A visitor may intervene in either order once per handoff attempt.
      while (decisions.length < choices.length) {
        const next = choices[decisions.length]
        if (
          next?.prompt === 'reroute-' + key &&
          !removed &&
          ['builder', 'reader', 'validator'].includes(next.value)
        ) {
          removed = next.value
          step(
            'rerouted',
            removed[0].toUpperCase() + removed.slice(1),
            'The Orchestrator sends the ' + removed + ' tasks to Reserve until this handoff.',
            3,
          )
        } else if (
          next?.prompt === 'corrupt-' + key &&
          !corruption &&
          ['date', 'duplicate'].includes(next.value)
        ) {
          corruption = next.value
        } else break
        decisions.push({ prompt: next.prompt, value: next.value })
      }
      if (chapter === 5) {
        dispatch('swarm', [
          { key: 'source', actor: 'Reader', text: 'Open twenty years of orders.' },
          { key: 'rules', actor: 'Builder', text: 'Read the approved definition.' },
          { key: 'returns', actor: 'Reader', text: 'Locate the credits ledger.' },
          { key: 'profile', actor: 'Validator', text: 'Count last month’s source rows.', after: ['source'] },
          { key: 'join', actor: 'Builder', text: 'Map credits to orders.', after: ['rules', 'returns'] },
        ])
      }

      chapter = 6
      const build = [
        '',
        'Preserve original order IDs.',
        'Match customer records and repair dates.',
        'Calculate last month’s revenue ' + definition + '.',
      ][layer]
      if (reason)
        step(
          'recast',
          'Orchestrator',
          reason === 'counts'
            ? 'Recount every batch against the source.'
            : 'Reconnect each order to its original record.',
        )
      const jobs: Job[] = [
        { key: 'load', actor: 'Reader', text: 'Read the ' + layers[layer - 1].toLowerCase() + ' records.' },
        { key: 'plan', actor: 'Builder', text: 'Load the ' + name.toLowerCase() + ' rules.' },
        { key: 'build', actor: 'Builder', text: build, after: ['load', 'plan'], duration: 6 },
      ]
      if (reason)
        jobs.push({
          key: reason,
          actor: 'Reader',
          after: ['build'],
          text:
            reason === 'counts'
              ? 'Attach source counts for each batch.'
              : 'Attach the original IDs to every row.',
        })
      if (policy.brief) {
        step('brief', 'Context Layer', 'Include the evidence in the build handoff.')
      }
      dispatch('build', jobs)

      // The same late partition is missing on the first silver pass of both
      // runs. The approved preflight repairs the candidate before validation.
      let candidate = layer === 2 && attempt === 1 ? rows.filter((b) => b.id !== 'Late') : rows.slice()
      if (policy.preflight && count(candidate) !== count(rows)) {
        step(
          'preflight',
          removed === 'reader' ? 'Reserve' : 'Reader',
          'Caught ' + (count(rows) - count(candidate)) + ' late orders before validation.',
          2,
        )
        candidate = rows.slice()
      }
      chapter = 7
      if (corruption)
        step('corrupt', 'You', corruption === 'date' ? 'Insert a broken date.' : 'Insert a duplicate batch.')
      if (corruption === 'date') candidate[0] = { ...candidate[0], day: 32 }
      if (corruption === 'duplicate') candidate.push({ ...candidate[0] })

      const check = (pass: number) => {
        const checks: Job[] = [
          { key: 'audit', actor: 'Validator', text: 'Compare source IDs, dates and totals.' },
        ]
        if (config === 'validator')
          checks.push({
            key: 'credits',
            actor: 'Date validator',
            text: 'Cross-check credit dates against the returns ledger.',
          })
        dispatch('test' + pass, checks)
        const issues: string[] = []
        if (new Set(candidate.map((b) => b.id)).size < candidate.length) issues.push('Duplicate batch A')
        if (candidate.some((b) => b.day < 1 || b.day > 31)) issues.push('Invalid day 32')
        if (rows.some((row) => !candidate.some((b) => b.id === row.id))) issues.push('Late batch missing')
        if (
          config === 'validator' &&
          candidate.some(
            (b) =>
              !orders.some(
                (source) => source.id === b.id && source.returns === b.returns && source.day === b.day,
              ),
          )
        )
          issues.push('Credit dates do not match the source')
        return issues
      }
      function recordCheck() {
        events[events.length - 1].checks = rows.map((batch) => {
          const output = candidate.filter((b) => b.id === batch.id)
          return {
            id: batch.id,
            source: batch.count,
            output: count(output),
            day: output[0]?.day ?? 0,
            sourceDay: batch.day,
          }
        })
      }
      const issues = check(1)
      if (issues.length) {
        step(
          'failed',
          removed === 'validator' ? 'Reserve' : 'Validator',
          issues.join(' · ') +
            '. ' +
            number(count(candidate)) +
            ' orders against ' +
            number(count(rows)) +
            '.',
        )
        recordCheck()
        chapter = 6
        dispatch('repair', [
          { key: 'restore', actor: 'Builder', text: 'Rebuild the affected batches from their original IDs.' },
        ])
        candidate = rows.slice()
        step(
          'repaired',
          removed === 'builder' ? 'Reserve' : 'Builder',
          'Restored the source dates and one copy of each batch.',
        )
        recordCheck()
        chapter = 7
        if (check(2).length) throw new Error('Repair failed the independent retest')
        step('learned', 'Context Layer', issues.join(' · ') + '. Compare each partition before handoff.')
      }
      if (count(candidate) !== count(orders) || amount(candidate, gross) !== amount(orders, gross)) {
        throw new Error('Unreconciled handoff')
      }
      step(
        'passed',
        removed === 'validator' ? 'Reserve' : 'Validator',
        name + ' passed. ' + number(count(candidate)) + ' orders match the source.',
      )
      recordCheck()
      if (!policy.brief)
        dispatch('notes', [
          { key: 'notes', actor: 'Reader', text: 'Collect the test notes for the handoff.' },
        ])
      chapter = 8
      step(
        'handoff',
        'Orchestrator',
        name + ' · ' + number(count(candidate)) + ' orders checked. No open issues.',
      )
      const answer = ask('gate-' + key, 'Approve ' + name.toLowerCase() + ' for handoff?', [
        ['approve', 'Approve ' + name.toLowerCase()],
        ['counts', 'Reject · Recount orders'],
        ['lineage', 'Reject · Show sources'],
      ])
      if (!answer) return snapshot()
      if (answer === 'approve') {
        step('approved', 'You', name + ' handoff approved.')
        rows = candidate
        break
      }
      reason = answer
      step(
        'rejected',
        'You',
        name + ' rejected. ' + (reason === 'counts' ? 'Recount the orders.' : 'Show the sources.'),
      )
      attempt++
    }
  }

  layer = 3
  chapter = 9
  const result = amount(rows, gross)
  step('delivered', 'Builder', 'Atlas revenue ' + definition + ' · ' + money(result))
  if (!ask('publish', 'Publish ' + money(result) + ' to Atlas?', [['publish', 'Publish']])) return snapshot()
  step('published', 'You', 'Published ' + money(result) + ' with the evidence.')
  step('accepted', 'Atlas', 'Finance accepted ' + money(result) + '.')
  return { ...snapshot(), result }
}
