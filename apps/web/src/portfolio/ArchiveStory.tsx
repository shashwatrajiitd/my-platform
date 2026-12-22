import { ArrowRight, ArrowUpRight, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { archive, github } from './content'
import ArchiveArt from './ArchiveArt'

type Beat = [string, string, string]
const sequences: Beat[][] = [
  [
    [
      'The first year',
      'Start with a single birth cohort. A population pyramid records its size as a bar at the youngest age.',
      'Advance 20 years',
    ],
    [
      'The wave moves up',
      'That cohort has entered adulthood. The new generation at the base can be larger or smaller.',
      'Advance to age 40',
    ],
    [
      'A generation in motion',
      'The original bar now sits in the middle. A model can repeat this for every age group, accounting for births, deaths and migration.',
      'Replay',
    ],
  ],
  [
    [
      'A flight in isolation',
      'A track shows where the aircraft is heading. What else is happening along the route?',
      'Add weather',
    ],
    [
      'A second layer',
      'Weather makes the path easier to interpret. The useful comparison requires both layers to share a time and a coordinate system.',
      'Add nearby tracks',
    ],
    [
      'One moving map',
      'Different feeds now occupy the same globe. A shared clock lets you follow their paths together.',
      'Replay',
    ],
  ],
  [
    [
      'A lunar eclipse',
      'A researcher collects evidence for a short astronomy post. The writing agent needs a clear claim it can support.',
      'Draft the post',
    ],
    [
      'A tempting embellishment',
      'A fluent caption can introduce a detail missing from the evidence. Inspect each claim before approving the draft.',
      'Review the claims',
    ],
    [
      'A shorter caption',
      'The unsupported line is removed. The remaining claim can be traced back to the research.',
      'Replay',
    ],
  ],
  [
    [
      'Lunch in one message',
      'A person describes dal and rice in a conversation. The food log needs a consistent way to record that meal.',
      'Parse the message',
    ],
    [
      'A structured entry',
      'The meal now has a place in a timeline. Repeated entries can be grouped by day.',
      'See the week',
    ],
    [
      'A little history',
      'A week of entries turns isolated messages into a record that can be revisited. This walkthrough uses sample meals.',
      'Replay',
    ],
  ],
  [
    [
      'A signal with a rhythm',
      'Three peaks appear at similar intervals. Which previous moments could help predict what comes next?',
      'Inspect attention',
    ],
    [
      'An echo in the past',
      'Attention can assign more weight to observations at similar phases of an earlier cycle.',
      'Extend the series',
    ],
    [
      'The next peak',
      'The projected segment is a forecast. Its error can only be measured once a new observation arrives.',
      'Replay',
    ],
  ],
  [
    [
      'Three jobs, one CPU',
      'A, B and C arrive together. Their run times are six, two and one time units. How much time will they spend waiting?',
      'Run in arrival order',
    ],
    [
      'A long queue',
      'Job A runs first. B waits six units and C waits eight. Average waiting time is 4.67 units.',
      'Run shortest first',
    ],
    [
      'Less time waiting',
      'C starts immediately. B waits one unit and A waits three. Average waiting time drops to 1.33 units for this workload.',
      'Replay',
    ],
  ],
  [
    [
      'Three translations',
      'All slots in a small translation cache are occupied. A is the oldest entry, followed by B and C.',
      'Access A',
    ],
    [
      'A cache hit',
      'The processor finds A without a page-table walk. Accessing it also makes A the most recently used entry.',
      'Request D',
    ],
    [
      'A replacement',
      'D misses. The least recently used policy evicts B, keeping A and C alongside D.',
      'Replay',
    ],
  ],
  [
    [
      'One free block',
      'The allocator has a contiguous region of 64 bytes. A request arrives for 24 bytes. This example omits metadata.',
      'Allocate 24 bytes',
    ],
    [
      'The split',
      'The first 24 bytes belong to the caller. The remaining 40 bytes can satisfy a second request.',
      'Release the block',
    ],
    [
      'One region again',
      'Both neighboring blocks are free. Merging them restores a 64-byte region for the next large allocation.',
      'Replay',
    ],
  ],
]

export default function ArchiveStory({ index, open }: { index: number; open: (i: number) => void }) {
  const [step, change] = useState(0)
  const [name, summary, slug] = archive[index]
  const [title, description, action] = sequences[index][step]
  return (
    <article className="case mini-story">
      <div className="mini-art">
        <ArchiveArt index={index} step={step} />
      </div>
      <div className="case-copy">
        <p className="mono accent">Archive / 0{index + 1}</p>
        <h2>{name}</h2>
        <p>{summary}</p>
        <div className="mini-track">
          {sequences[index].map(([name], i) => (
            <button
              key={name}
              aria-label={'Scene ' + (i + 1) + ' ' + name}
              onClick={() => change(i)}
              aria-current={step === i ? 'step' : undefined}
            />
          ))}
        </div>
        <div key={step} aria-live="polite" className="mini-copy">
          <p className="mono">Illustration / 0{step + 1} of 03</p>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        <button className="pill solid" onClick={() => change((step + 1) % 3)}>
          {action}
          {step === 2 ? <RotateCcw /> : <ArrowRight />}
        </button>
        <div className="actions">
          <a className="pill" href={github + '/' + slug} target="_blank" rel="noreferrer">
            GitHub <ArrowUpRight />
          </a>
          <button className="pill" onClick={() => open((index + 1) % archive.length)}>
            Next story <ArrowRight />
          </button>
        </div>
      </div>
    </article>
  )
}
