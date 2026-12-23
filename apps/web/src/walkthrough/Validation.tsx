import { useState, useEffect, useRef } from 'react'
import { Check, CircleAlert, CircleCheck, Clock3, History, LoaderCircle, X } from 'lucide-react'
import type { Actions } from './Core'
import type { Beat } from './schema'
import { layers } from './content'
import { settle } from './motion'
import './validation.css'

type Rows = NonNullable<Beat['checks']>
const format = (value: number) => value.toLocaleString('en-US')
const mismatch = (row: Rows[number]) => row.source !== row.output || row.sourceDay !== row.day

function differences(rows: Rows, fixed: boolean) {
  return rows
    .filter(mismatch)
    .map((row) => {
      if (!row.output)
        return format(row.source) + ' ' + row.id.toLowerCase() + ' orders ' + (fixed ? 'restored' : 'missing')
      if (row.output > row.source) return 'Duplicate ' + row.id + (fixed ? ' removed' : '')
      return fixed ? 'Day ' + row.day + ' → day ' + row.sourceDay : 'Invalid day ' + row.day
    })
    .join(' · ')
}

function Comparison({ rows, layer }: { rows: Rows; layer: number }) {
  const total = (column: 'source' | 'output') => rows.reduce((sum, row) => sum + row[column], 0)
  const table = useRef<HTMLTableElement>(null)
  useEffect(() => {
    if (rows.some(mismatch)) settle(table.current?.querySelector('tr[data-issue=true]') ?? null, 0, -24)
  }, [rows])
  const maximum = Math.max(1, ...rows.flatMap((row) => [row.source, row.output]))
  return (
    <table ref={table} className="av-table" aria-label="Source and output orders by batch">
      <thead>
        <tr>
          <th scope="col">Batch</th>
          <th scope="col">Source</th>
          <th scope="col">{layers[layer]}</th>
          <th scope="col" aria-label="Result" />
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const issue = mismatch(row)
          const Result = issue ? CircleAlert : Check
          return (
            <tr key={row.id} data-issue={issue}>
              <th scope="row">{row.id}</th>
              {(['source', 'output'] as const).map((field) => {
                const day = field === 'source' ? row.sourceDay : row.day
                return (
                  <td key={field}>
                    {format(row[field])} <small>{day ? 'Day ' + day : 'Missing'}</small>
                    <span aria-hidden="true">
                      <i style={{ width: (100 * row[field]) / maximum + '%' }} />
                    </span>
                  </td>
                )
              })}
              <td>
                <Result size={15} aria-label={issue ? 'Mismatch' : 'Matches'} />
              </td>
            </tr>
          )
        })}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Orders</th>
          <td>{format(total('source'))}</td>
          <td data-issue={total('source') !== total('output')}>{format(total('output'))}</td>
          <td />
        </tr>
      </tfoot>
    </table>
  )
}

function Pending({ events }: { events: Beat[] }) {
  const jobs = events.filter(
    (event) => event.kind === 'queued' && (event.chapter === 7 || event.task?.endsWith('-build')),
  )
  return (
    <div className="av-pending">
      {jobs.length
        ? jobs.map((job) => {
            const last = events.filter((e) => e.task === job.task).at(-1)!
            const Icon = last.kind === 'done' ? CircleCheck : last.kind === 'started' ? LoaderCircle : Clock3
            return (
              <div key={job.id} data-state={last.kind}>
                <Icon size={16} />
                <div>
                  <strong>{job.actor}</strong> · {last.kind}
                  <br />
                  {job.text}
                </div>
              </div>
            )
          })
        : 'Waiting for input from the previous step.'}
    </div>
  )
}

// Only the visible event prefix belongs to the inspector. In particular, a
// completed replay may contain a repair or a later approval for this same layer.
export function Validation({ visit, live }: Actions) {
  const { layer, attempt, chapter, id } = visit
  const [view, setView] = useState({ id, history: false, original: false })
  const history = view.id === id && view.history
  const events = live.events.filter((e) => e.tick <= live.tick && e.layer === layer && e.attempt === attempt)
  const latest = events.filter((e) => e.checks).at(-1)
  const failure = events.find((e) => e.kind === 'failed')
  const repair = events.find((e) => e.kind === 'started' && e.task?.endsWith('-restore'))
  const repaired = events.find((e) => e.kind === 'repaired')
  const passed = events.find((e) => e.kind === 'passed')
  const review = events.filter((e) => e.chapter === 8).at(-1)
  const original = !!repaired && view.id === id && view.original
  const rows = (original ? failure : latest)?.checks
  const state = original
    ? 'Original issue'
    : review?.kind === 'approved'
      ? 'Approved'
      : review?.kind === 'rejected'
        ? 'Returned'
        : review?.kind === 'waiting'
          ? 'Awaiting approval'
          : review
            ? 'Ready for review'
            : passed
              ? 'Passed'
              : repaired
                ? 'Retesting'
                : repair
                  ? 'Repairing'
                  : failure
                    ? 'Mismatch'
                    : events.length
                      ? 'Checking'
                      : 'Pending'
  const issue = state === 'Mismatch' || state === 'Returned' || original
  const good = state === 'Approved' || state === 'Passed'
  const tone = issue ? 'issue' : good ? 'good' : review ? 'wait' : 'active'
  const Status = issue ? CircleAlert : good ? CircleCheck : review || !events.length ? Clock3 : LoaderCircle
  const log = live.events
    .filter(
      (e) =>
        e.tick <= live.tick &&
        (e.kind === 'configured' ||
          (e.layer === layer &&
            e.attempt === attempt &&
            (e.chapter >= 6 || e.kind === 'rerouted') &&
            !['queued', 'dispatch'].includes(e.kind) &&
            (e.kind !== 'handoff' || e.chapter === 8))),
    )
    .reverse()
  const returned = review?.kind === 'rejected' && !original
  const evidence = original ? failure : returned ? review : repair && !repaired ? repair : latest
  const summary = returned
    ? review.text
    : failure?.checks
      ? differences(failure.checks, !!repaired && !original)
      : passed
        ? 'All batches match the source.'
        : events.length
          ? 'Comparing IDs, dates and order counts.'
          : ''
  return (
    <section className="av-checks" aria-label={layers[layer] + ' validation'}>
      <div className="av-body">
        <div className="av-head">
          <strong>{history ? 'History' : layers[layer] + (chapter === 8 ? ' review' : ' checks')}</strong>
          {!history && repaired && (
            <button
              type="button"
              aria-pressed={original}
              onClick={() => setView({ id, history: false, original: !original })}
            >
              {original ? 'Latest' : 'Before fix'}
            </button>
          )}
          <button
            type="button"
            aria-pressed={history}
            onClick={() => setView({ id, history: !history, original })}
          >
            {history ? (
              <>
                <X size={15} />
                Close
              </>
            ) : (
              <>
                <History size={15} />
                History
              </>
            )}
          </button>
        </div>
        {history ? (
          <ol className="av-log" aria-label="Visible activity, newest first" tabIndex={0}>
            {log.map((e) => (
              <li key={e.id} data-event={e.kind}>
                <div>
                  <strong>{e.actor}</strong> · {e.kind}
                  <small>Tick {e.tick}</small>
                </div>
                {e.text}
              </li>
            ))}
            {!log.length && <li>No recorded activity yet.</li>}
          </ol>
        ) : (
          <>
            <div className="av-state" data-tone={tone} role="status">
              <Status size={16} />
              {state}
              <small>Attempt {attempt}</small>
            </div>
            {rows ? (
              <div className="av-data">
                <Comparison rows={rows} layer={layer} />
              </div>
            ) : (
              <Pending events={events} />
            )}
            {summary && (
              <div className="av-note">
                <div>
                  {summary}
                  {evidence && (
                    <small>
                      {evidence.actor} · tick {evidence.tick}
                    </small>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
