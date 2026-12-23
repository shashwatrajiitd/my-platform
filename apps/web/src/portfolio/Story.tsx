import type { CSSProperties } from 'react'
import {
  ArrowRight,
  Download,
  FileCheck2,
  Globe,
  ListChecks,
  Play,
  RotateCcw,
  ScanEye,
  Square,
  SquareTerminal,
} from 'lucide-react'
import { BrowserRun, Report, Scenarios, Shot, Target, Verification } from './TestScreens'
import { reportUrl, targetUrl } from './testReport'
import { useStory } from './useStory'

const scenes = [
  {
    label: 'Write',
    title: 'Write the scenarios.',
    text: 'I built a QA platform at Turgon AI. In this demo, one agent writes a test for pausing a run. Another writes a test for resuming it.',
    action: 'Set URL',
    icon: SquareTerminal,
    screen: 'Test scenarios',
    shot: Scenarios,
    duration: 3000,
  },
  {
    label: 'URL',
    title: 'Set the target.',
    text: 'Both agents send their scenarios to the QA platform. I give it the URL for Atlas, the sample project we’ll test.',
    action: 'Run tests',
    icon: ListChecks,
    screen: 'QA platform',
    shot: Target,
    duration: 2900,
  },
  {
    label: 'Agent',
    title: 'Watch the agent.',
    text: 'Atlas opens in a browser. I connected the Claude Agent SDK to Playwright so the agent can click Pause, check the counter and click Resume.',
    action: 'Review results',
    icon: Globe,
    screen: targetUrl.replace('https://', ''),
    shot: BrowserRun,
    duration: 6200,
  },
  {
    label: 'Verify',
    title: 'Check the evidence.',
    text: 'A second model acts as the tester. It captures two screenshots and checks the recording. Progress held at 42%, then climbed to 68% after Resume.',
    action: 'Generate report',
    icon: ScanEye,
    screen: 'QA tester',
    shot: Verification,
    duration: 3900,
  },
  {
    label: 'Report',
    title: 'Read the report.',
    text: 'The report pairs each result with a screenshot. Both tests pass here. On its first real run, the platform caught six bugs.',
    action: 'Replay story',
    icon: FileCheck2,
    screen: 'Test report',
    shot: Report,
    duration: 1500,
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

function TestVisual({ current, jump, motion, playing, playAll, take, scrub }: ReturnType<typeof useStory>) {
  const { screen, action, icon: Icon, shot, duration } = scenes[current]
  const last = current === scenes.length - 1
  return (
    <div className="test-visual" data-step={current} data-motion={motion}>
      <LightTrails />
      <div className="test-stack">
        <div className="test-glass" aria-hidden="true" />
        <div className="test-glass" aria-hidden="true" />
        <div className="test-screen">
          <div className="test-chrome">
            <i />
            <i />
            <i />
            <span key={screen}>
              <Icon />
              {screen}
            </span>
          </div>
          <div className="test-content" key={`${current}-${motion}-${take}`}>
            <Shot motion={motion} scrub={scrub} duration={duration} render={shot} />
          </div>
          <div className="test-actions">
            <button
              className="test-next"
              onClick={last && motion === 'animate' ? playAll : () => jump(last ? 0 : current + 1)}
            >
              {action} {last ? <RotateCcw /> : <ArrowRight />}
            </button>
            {last ? (
              <a href={reportUrl()} download="atlas-qa-042.html" aria-label="Download report">
                <Download /> Download
              </a>
            ) : (
              <button className="test-play" onClick={playAll}>
                {playing ? (
                  <>
                    <Square fill="currentColor" /> Stop
                  </>
                ) : (
                  <>
                    <Play fill="currentColor" /> Play all
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Story() {
  const story = useStory(scenes)
  const { root, current, jump } = story
  return (
    <div className="story" ref={root} id="agent-test" role="region" aria-label="Inside an agent test">
      <div className="stage">
        <TestVisual {...story} />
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
              <button
                key={label}
                aria-pressed={current === i}
                onClick={() => jump(i)}
                style={{ '--step': i, '--count': scenes.length } as CSSProperties}
              >
                <span>0{i + 1}</span> {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
