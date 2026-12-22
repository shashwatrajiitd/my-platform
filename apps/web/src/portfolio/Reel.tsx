import ProjectPreview from './ProjectPreview'
import { useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { projects } from './content'

type Beat = [string, string, string, string]
const stories: Beat[][] = [
  [
    [
      'A lesson on orbital motion',
      'One sentence has to become a film. First, decide how to break it into shots.',
      'Plan three shots',
      'Orbit · Axis · Revolution',
    ],
    [
      'The camera is too close',
      'The renderer finished without an error. Can you see the entire orbit?',
      'Inspect frame 42',
      'The outer ring falls outside the frame.',
    ],
    [
      'The second take',
      'Send a precise framing note back to the scene worker.',
      'Pull the camera back',
      'All eight rings fit inside the shot.',
    ],
  ],
  [
    [
      '“Where did he work on ads?”',
      'The question arrives without a company name. Search the portfolio for evidence.',
      'Find passages',
      'Three candidates match parts of the question.',
    ],
    [
      'One sentence matters',
      'Only the Samsung passage ties forecasting to an ad platform.',
      'Isolate the source',
      'Samsung R&D · May–July 2024',
    ],
    [
      'A claim you can check',
      'Verify the figure in a separate execution step. How fast is 80 milliseconds?',
      'Run 80 ÷ 1000',
      '0.08 seconds · Samsung ad anomaly detection',
    ],
  ],
  [
    [
      'A table with a missing key',
      'A customer export has three fields. The receiving system needs a stable identifier.',
      'Profile the rows',
      'name · customer_id · email',
    ],
    [
      'Two plausible matches',
      'Names repeat. Route customer_id to the destination key instead.',
      'Map by ID',
      'customer_id → account_id',
    ],
    [
      'Before the first write',
      'Test the rule against three sample rows. One has an empty identifier.',
      'Run a dry check',
      '2 ready · 1 held for review · 0 written',
    ],
  ],
]

export default function Reel({
  index,
  step,
  change,
}: {
  index: number
  step: number
  change: (n: number) => void
}) {
  const [done, mark] = useState<number[]>([])
  const active = done.includes(step)
  const [title, problem, action, result] = stories[index][step]
  return (
    <div className={'reel reel-' + index}>
      <ProjectPreview index={index} step={step} active={active} />
      <div className="reel-track">
        {projects[index].steps.map(([label], i) => (
          <button
            key={label}
            onClick={() => change(i)}
            aria-current={step === i ? 'step' : undefined}
            aria-label={'Chapter ' + (i + 1) + ' · ' + label}
            className="mono"
          >
            0{i + 1} / {label}
          </button>
        ))}
      </div>
      <div className="reel-sub" key={step}>
        <p className="mono">Interactive example · {step + 1} / 3</p>
        <h4>{title}</h4>
        <p aria-live="polite">{active ? result : problem}</p>
        <button
          className="pill"
          onClick={() => {
            if (!active) mark([...done, step])
            else if (step < 2) change(step + 1)
            else {
              mark([])
              change(0)
            }
          }}
        >
          {active ? (step === 2 ? 'Replay story' : 'Next chapter') : action}
          {active && step === 2 ? <RotateCcw /> : <ArrowRight />}
        </button>
      </div>
    </div>
  )
}
