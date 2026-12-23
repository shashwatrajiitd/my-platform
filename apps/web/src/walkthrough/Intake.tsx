import { ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'
import type { Actions } from './Core'

const sources = [
  ['SOW', 'Requirement', 'Intake', 'One revenue figure by Friday.'],
  ['Call', 'Person', 'Analyst', '“Finance needs last month’s total. Count every return.”'],
  ['Chat', 'Risk', 'Reader', 'Late credits sometimes arrive in a separate file.'],
  ['Orders', 'System', 'Validator', 'The orders, billing and returns totals disagree.'],
]

export function Intake({
  actions,
  p,
  config,
  select,
}: {
  actions: Actions
  p: number
  config: string
  select: (s: string) => void
}) {
  const { run, visit, choose, next, live } = actions
  const [source, pick] = useState(-1)
  const item = sources[source < 0 ? Math.min(3, Math.floor(p * 5)) : source]
  const answer = live.events.find((e) => e.kind === 'answered')
  const brd = live.events.find((e) => e.kind === 'drafted' && e.chapter === 3)
  const prd = live.events.find((e) => e.text.startsWith('PRD'))
  const forward = (
    <button className="pill solid" onClick={next}>
      Continue <ArrowRight />
    </button>
  )
  const prompt = run.waiting
  if (visit.chapter === 2)
    return (
      <>
        <div className="atl-tabs">
          {sources.map(([label], i) => (
            <button key={label} aria-pressed={item === sources[i]} onClick={() => pick(i)}>
              {label}
            </button>
          ))}
        </div>
        <div className="atl-note" aria-live="polite">
          <strong>
            {item[2]} · {item[1]}
          </strong>
          {item[3]}
        </div>
        {forward}
      </>
    )
  if (visit.chapter === 3)
    return (
      <>
        <div className="atl-glass">
          <span className="mono">
            <em>Analyst</em> · Revenue
          </span>
          {!answer ? (
            <>
              <div>Revenue, gross or net of returns?</div>
              <div className="atl-actions">
                {(prompt?.id === 'revenue'
                  ? prompt.options
                  : [
                      ['net', 'Net of returns'],
                      ['gross', 'Gross'],
                      ['client', 'Ask Atlas'],
                    ]
                ).map(([value, label]) => (
                  <button key={value} className="pill" onClick={() => choose('revenue', value, false)}>
                    {label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div>
                <em>{answer.actor}</em> · {answer.text}
              </div>
              <div>{brd?.text}</div>
              {prd && <div>{prd.text}</div>}
              <button
                className="atl-link"
                onClick={() => choose('revenue', answer.text.includes('gross') ? 'net' : 'gross', false)}
              >
                Switch to {answer.text.includes('gross') ? 'net' : 'gross'}
              </button>
            </>
          )}
        </div>
        {prompt?.id === 'brd' && brd ? (
          <button className="pill solid" onClick={() => choose('brd', 'approve', false)}>
            Approve BRD <Check />
          </button>
        ) : prd ? (
          forward
        ) : null}
      </>
    )
  const applied =
    run.decisions.find((d) => d.prompt === 'configure')?.value === config
      ? live.events.find((e) => e.kind === 'configured')
      : undefined
  return (
    <>
      <div className="atl-tabs">
        {['apply', 'model', 'validator'].map((id, i) => (
          <button key={id} aria-pressed={id === config} onClick={() => select(id)}>
            {['Standard', 'Swap model', 'Fit validator'][i]}
          </button>
        ))}
      </div>
      <div className="atl-note">
        <strong>
          {p > 0.32 && p < 0.6 ? 'Builder · Skills / tools / model / limits' : 'Configurator · SOW §3'}
        </strong>
        {applied?.text ??
          (config === 'validator'
            ? 'Add an independent date and returns check.'
            : config === 'model'
              ? 'Use a parallel model to match customers.'
              : 'Match every order to one revenue figure. Three handoffs need approval.')}
      </div>
      <div className="atl-actions">
        <button className="pill solid" onClick={() => choose('configure', config)}>
          {applied ? 'Apply again' : 'Apply'} <ArrowRight />
        </button>
        {applied && forward}
      </div>
    </>
  )
}
