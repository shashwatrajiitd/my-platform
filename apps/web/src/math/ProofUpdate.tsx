import { ChevronDown } from 'lucide-react'

export default function ProofUpdate() {
  return (
    <details className="mx-update">
      <summary>
        <span className="math-kicker">Research update · 22 Dec 2026</span>
        <span>
          Levent Alpöge and OpenAI announced separate proofs that include the Riemann hypothesis. Both passed
          independent checks in Lean.
        </span>
        <span>
          What was checked? <ChevronDown size={16} />
        </span>
      </summary>
      <p>
        <b>20 November.</b>{' '}
        <a href="https://alpo.ge/remark.pdf" target="_blank" rel="noreferrer">
          Levent Alpöge
        </a>{' '}
        announced a proof developed with Claude that also covers Dirichlet L-functions.{' '}
        <a href="https://math.mit.edu/~drew/grh/" target="_blank" rel="noreferrer">
          Andrew Sutherland at MIT
        </a>{' '}
        documented checks of the formal proof.
      </p>
      <p>
        <b>4 December.</b> The{' '}
        <a
          href="https://www.claymath.org/news/millennium-prize-problems-update/"
          target="_blank"
          rel="noreferrer"
        >
          Clay Mathematics Institute
        </a>{' '}
        acknowledged the announcement and emphasized the need for human understanding and broad acceptance in
        the prize process.
      </p>
      <p>
        <b>12 December.</b>{' '}
        <a
          href="https://github.com/openai/math/tree/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026"
          target="_blank"
          rel="noreferrer"
        >
          OpenAI
        </a>{' '}
        released a manuscript and Lean proof for the extended hypothesis about Dedekind zeta functions. For
        the rational numbers this includes the classical result shown here.
      </p>
      <p>
        <b>What the checks mean.</b>{' '}
        <a href="https://math.mit.edu/~drew/erh/" target="_blank" rel="noreferrer">
          Sutherland
        </a>{' '}
        and{' '}
        <a href="https://www.math.uwaterloo.ca/~mrubinst/openai_erh/" target="_blank" rel="noreferrer">
          Michael Rubinstein at Waterloo
        </a>{' '}
        report successful checks of OpenAI’s formal proof. Lean verifies deductions from precise definitions
        and assumptions. Reviewing how those statements match the manuscript and awarding a Millennium Prize
        are separate steps.
      </p>
    </details>
  )
}
