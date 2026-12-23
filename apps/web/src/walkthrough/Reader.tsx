import Image from 'next/image'
import { ArrowUpLeft } from 'lucide-react'
import { chapters, settings } from './content'

const pages = [
  'The statement of work asks Atlas to reconcile twenty years of orders by Friday. Orders says $2,418,600. Billing says $2,361,900. The returns desk says $2,347,200.',
  'Intake reads the signed scope. The analyst follows the finance call. The reader spots a late return in chat. The validator compares the three systems.',
  'Each fact becomes a star in the shared Context Layer. Atlas chooses net revenue. The business requirements document records that answer. The product requirements document specifies that every order must survive reconciliation.',
  'The Configurator fits builders, independent validators and three human gates to the signed scope. A person checks that plan and presses Apply.',
  'A reader opens the source files while a builder reads the approved definition. The validator counts the orders as soon as the reader is done. A reserve agent can take over.',
  'Duplicates merge in bronze. Silver repairs dates and matches customers. Gold applies the agreed definition of revenue.',
  'The silver check finds 12,462 orders instead of 12,480. A late batch is missing. The builder restores all 18 orders. An independent second count passes.',
  'Each layer stops at a human gate. Rejecting a handoff sends it back with a reason. Only the reviewed work can continue.',
  'Atlas accepts $2,347,200 after $71,400 in returns. The figure links back through three approvals, the failed test, the definition of revenue and clause 3 of the contract.',
  'The fleet proposes checking for late orders, attaching evidence earlier and keeping the definition. Only changes approved by a person can affect another run.',
  'Atlas submits a new month with the same hidden gap. An approved check catches it before validation. Rejecting that proposal would let the same 18 orders go missing again.',
  'The final map joins the documents, agents, failures and approvals. Other templates handle migration, support and nightly reports.',
]

export function Reader({ visible }: { visible: boolean }) {
  return (
    <div className={visible ? 'atl-reader' : 'sr-only'}>
      {visible && (
        <div className="atl-line mono">
          <a href="/#atlas">
            <ArrowUpLeft size={15} /> Portfolio
          </a>{' '}
          Simulated run
        </div>
      )}
      <h1>Walk through my work at Turgon</h1>
      <p>
        Take one project from signed SOW to delivery, with a fleet of agents that learns from it. This
        illustrated example follows {settings.platform} through a fictional month at Atlas.
      </p>
      {chapters.map(([figure, title, line, law], i) => (
        <section key={figure} id={'figure-' + (i + 2)}>
          {visible && (
            <figure>
              <Image
                unoptimized
                loading={i > 0 ? 'lazy' : 'eager'}
                width={720}
                height={560}
                alt={figure}
                src={'/walkthrough/stills/' + (i + 1) + '.jpg'}
              />
              <figcaption className="mono">
                Fig. {String(i + 2).padStart(2, '0')}　/　{figure} · {law}
              </figcaption>
            </figure>
          )}
          <div>
            <h2>{title}</h2>
            <p>{line}</p>
            <p>{pages[i]}</p>
            {visible && i === 6 && (
              <a className="atl-link" href="/#agent-test">
                Inside an agent test ↗
              </a>
            )}
            {visible && i < 11 && (
              <a className="atl-link" href={'#figure-' + (i + 3)}>
                Next figure ↓
              </a>
            )}
          </div>
        </section>
      ))}
      <p>{settings.credit}</p>
    </div>
  )
}
