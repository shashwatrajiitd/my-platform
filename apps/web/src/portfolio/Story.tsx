import { ArrowRight, Check, CircleCheck, Globe, Pause, Play, RotateCcw, SquareTerminal } from 'lucide-react'
import { useStory } from './useStory'

const scenes = [
  {
    label: 'Scenario',
    title: 'Start with a sentence.',
    text: 'Can an agent pause a run and pick up where it left off? At Turgon AI, I built a system that turns a request like this into a browser test.',
    action: 'Run example',
    icon: SquareTerminal,
    screen: 'Test prompt',
  },
  {
    label: 'Action',
    title: 'Watch the browser.',
    text: 'I connected the Claude Agent SDK to Playwright through MCP. Watch the line flatten as the agent clicks Pause, then climb again when it clicks Resume.',
    action: 'Review evidence',
    icon: Globe,
    screen: 'Project / Run',
  },
  {
    label: 'Evidence',
    title: 'Check what happened.',
    text: 'A second model compares the recording with the prompt. This example passes. The first real test run caught six bugs in the platform.',
    action: 'Replay example',
    icon: CircleCheck,
    screen: 'Review / Trace',
  },
]

// A bundle of fine light trails threads behind the browser at different depths.
function LightTrails() {
  return (
    <svg className="test-trails" viewBox="0 0 1000 680" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="test-ray" x1="0" x2="1">
          <stop stopColor="#ee3505" stopOpacity="0" />
          <stop offset=".23" stopColor="#ff5420" />
          <stop offset=".41" stopColor="#ffbf6f" />
          <stop offset=".62" stopColor="#ff6321" />
          <stop offset=".82" stopColor="#ee3d00" />
          <stop offset="1" stopColor="#f23e0a" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1].map((set) => (
        <g key={set} stroke="url(#test-ray)">
          {Array.from({ length: 34 }, (_, i) => {
            const j = i - 17
            const d = set
              ? `M0 ${210 + j * 8} C305 ${260 - j * 6} 316 ${813 + j * 7} 696 ${483 + j * 3} S850 ${211 - j * 6} 1000 240`
              : `M0 ${560 - j * 10} C394 ${753 - j * 2} 307 ${182 + j * 14} 590 ${137 + j * 2} S786 ${451 - j * 10} 1000 290`
            return (
              <path
                key={i}
                d={d}
                opacity={i % 8 === 0 ? 0.9 : 0.18 + (i % 5) * 0.067}
                strokeWidth={i % 8 === 0 ? 1.3 : 0.72}
                strokeDasharray={i % 3 === 0 ? '1 5' : undefined}
              />
            )
          })}
        </g>
      ))}
    </svg>
  )
}

function RunTrace({ active }: { active: boolean }) {
  return (
    <div className="test-timeline" aria-hidden={!active}>
      <svg viewBox="0 0 360 78" fill="none" aria-hidden="true">
        <path d="M0 14H360 M0 39H360 M0 64H360" stroke="#fff2" strokeDasharray="2 4" />
        <rect x="117" width="102" height="78" fill="#ffab5721" />
        <path d="M117 0V78M219 0V78" stroke="#ff996488" strokeDasharray="3 3" />
        <path
          className="test-path"
          pathLength="1"
          d="M0 70L16 65L24 66L37 57L43 59L50 54L70 52L83 44L98 45L117 38H219L234 35L247 29L261 31L277 22L294 20L301 16L310 19L325 10L337 13L360 5"
          stroke="#ff9255"
          strokeLinejoin="round"
          strokeWidth="2.5"
        />
        {[117, 219].map((x) => (
          <circle key={x} cx={x} cy={38} r="5" fill="#ffb381" />
        ))}
      </svg>
      <div>
        <span>
          <Play /> Running
        </span>
        <span>
          <Pause /> Paused
        </span>
        <span>
          <Play /> Resumed
        </span>
      </div>
    </div>
  )
}

function TestVisual({ current, next }: { current: number; next: () => void }) {
  return (
    <div className="test-visual" data-step={current}>
      <LightTrails />
      <div className="test-stack">
        <div className="test-glass" aria-hidden="true" />
        <div className="test-glass" aria-hidden="true" />
        <div className="test-screen">
          <div className="test-chrome">
            <i />
            <i />
            <i />
            {scenes.map(({ screen, icon: Icon }, i) => (
              <span key={screen} aria-hidden={current !== i}>
                <Icon />
                {screen}
              </span>
            ))}
          </div>
          <div className="test-content">
            <p aria-hidden={current !== 0}>
              Open the project, pause the run, then resume it.
              <i />
            </p>
            <RunTrace active={current === 1} />
            <div className="test-report" aria-hidden={current !== 2}>
              {['Project opened', 'Run paused', 'Progress resumed'].map((item, i) => (
                <div key={item}>
                  <Check /> {item} <span>{['Screenshot', 'Video', 'Timeline'][i]}</span>
                </div>
              ))}
            </div>
          </div>
          <button className="test-next" onClick={next}>
            {scenes[current].action} {current === 2 ? <RotateCcw /> : <ArrowRight />}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Story() {
  const { root, current, jump } = useStory()
  return (
    <div className="story" ref={root} id="agent-test" role="region" aria-label="Inside an agent test">
      <div className="stage">
        <TestVisual current={current} next={() => jump((current + 1) % scenes.length)} />
        <div className="test-story">
          <p className="mono">
            <em>Turgon AI</em> / Inside an agent test
          </p>
          <div className="test-copy" aria-live="polite" aria-atomic="true">
            {scenes.map(({ title, text }, i) => (
              <div
                key={title}
                className={current === i ? 'sequence' : undefined}
                aria-hidden={current !== i}
                data-side={i < current ? 'before' : 'after'}
              >
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
          <div className="story-nav" role="group" aria-label="Test stages">
            {scenes.map(({ label }, i) => (
              <button key={label} aria-pressed={current === i} onClick={() => jump(i)}>
                0{i + 1} {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
