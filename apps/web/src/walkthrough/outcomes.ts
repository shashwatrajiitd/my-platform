import type { Beat, Run, Policy } from './schema'
import { demo } from './simulation'

// Walk the actual dependency graph. A label is selectable only if the
// accepted total descends from that event, including rejected attempts.
export function provenance(run: Run) {
  const byId = new Map(run.events.map((e) => [e.id, e]))
  const seen = new Set<string>()
  const line: Beat[] = []
  const queue = run.events.filter((e) => e.kind === 'accepted').map((e) => e.id)
  while (queue.length) {
    const id = queue.pop()!
    const e = byId.get(id)
    if (!e || seen.has(id)) continue
    seen.add(id)
    line.push(e)
    queue.push(...e.causes)
  }
  return line.sort((a, b) => b.tick - a.tick || run.events.indexOf(b) - run.events.indexOf(a))
}

export function landmarks(run: Run) {
  const all = provenance(run)
  return [
    ...[3, 2, 1].map((layer) => all.find((e) => e.kind === 'approved' && e.layer === layer)),
    all.find((e) => e.kind === 'failed' && e.layer === 2),
    all.find((e) => e.kind === 'answered'),
    all.find((e) => e.kind === 'drafted' && e.text.startsWith('BRD')),
    all.find((e) => e.kind === 'signed'),
  ].filter((e): e is Beat => !!e)
}

export const proposals = [
  ['preflight', 'Sharpen the check', 'Check for late orders before validating Silver.'],
  ['brief', 'Change the handoff', 'Attach evidence during the build so the reader can skip a second trip.'],
  ['memory', 'Keep the definition', 'Remember how Atlas counts returns on its next request.'],
] as const
export type Vote = boolean | null
export const undecided: Vote[] = [null, null, null]
export function improve(seed: number, run: Run, votes: Vote[]) {
  if (run.result === undefined || votes.length !== 3 || votes.includes(null)) return
  const policy: Policy = {
    preflight: votes[0] === true,
    brief: votes[1] === true,
    memory: votes[2] === true,
    definition: run.decisions.find((e) => e.prompt === 'revenue')?.value === 'gross' ? 'gross' : 'net',
  }
  // Keep the same equipment for both runs. The second job uses the same
  // approval protocol, with the demonstrator taking the human side.
  const setup = run.decisions.filter(
    (d) =>
      ['sign', 'revenue', 'brd', 'configure', 'start'].includes(d.prompt) &&
      !(d.prompt === 'revenue' && policy.memory),
  )
  return demo(seed, setup, 9, policy)
}
