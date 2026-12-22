import Link from 'next/link'
import { useEffect, useReducer, useRef, useState } from 'react'
import { ArrowRight, Network, Play, Terminal as TerminalIcon, Waypoints } from 'lucide-react'
import { terminalReducer } from '@/profiles/developer/hooks/useTerminalReducer'
import { useCodeExecution } from '@/profiles/developer/hooks/useCodeExecution'
import { answer } from './knowledge'
import { bio, projects, roles, email } from './content'
import { Heading } from './Work'
import Graph from './Graph'
import Classifier from './Classifier'

function Python() {
  const [code, setCode] = useState(
    'roles = ' + JSON.stringify(roles.map((r) => r.name)) + '\nfor role in roles:\n    print(role)',
  )
  const [terminal, dispatch] = useReducer(terminalReducer, { lines: [], state: 'idle' })
  const { run } = useCodeExecution(dispatch)
  return (
    <>
      <textarea
        aria-label="Python code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
      />
      <button className="text-link" disabled={terminal.state === 'running'} onClick={() => run(code)}>
        <Play size={15} /> Run Python
      </button>
      <pre role="log">
        {terminal.lines.map((l) => l.text).join('\n')} {terminal.state}
      </pre>
    </>
  )
}

const commands = [
  'help',
  'whoami',
  'projects',
  'open 1',
  'experience',
  'skills',
  'contact',
  'ask <question>',
  'clear',
]
function Terminal({ open }: { open: (i: number) => void }) {
  const [history, set] = useState<{ command: string; result: string }[]>([])
  const [cursor, change] = useState(0)
  const [line, type] = useState('')
  const [python, toggle] = useState(false)
  const log = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [history])
  function execute() {
    const command = line.trim()
    if (!command) return
    const [name, ...args] = command.toLowerCase().split(/\s+/)
    const index = Number(args[0]) - 1
    type('')
    let result = ''
    switch (name) {
      case 'clear':
        set([])
        change(0)
        return
      case 'help':
        result = commands.join('  ·  ')
        break
      case 'whoami':
        result = bio
        break
      case 'contact':
        result = email
        break
      case 'projects':
        result = projects.map((p, i) => i + 1 + '. ' + p.name).join('\n')
        break
      case 'experience':
        result = roles.map((r) => r.name + ' · ' + r.position + ' · ' + r.date).join('\n')
        break
      case 'skills':
        result = answer('skills').text
        break
      case 'ask':
        result = answer(args.join(' ')).text
        break
      case 'open':
        if (projects[index]) {
          open(index)
          result = projects[index].name
        } else result = 'Use open 1, open 2 or open 3.'
        break
      default:
        result = 'Unknown command. Type help for a list of commands.'
    }
    set([...history, { command, result }])
    change(history.length + 1)
  }
  return (
    <div className="terminal">
      <div className="terminal-header">
        shashwat ~ /portfolio
        {process.env.NEXT_PUBLIC_API_URL && (
          <button onClick={() => toggle(!python)}>{python ? 'Portfolio shell' : 'Python runner'}</button>
        )}
      </div>
      {python ? (
        <Python />
      ) : (
        <>
          <div className="output" role="log" ref={log}>
            <p>Portfolio shell · Type help or use ↑ ↓ for history.</p>
            <p>{commands.join('  ·  ')}</p>
            {history.map(({ command, result }, i) => (
              <div key={i}>
                <em>❯ {command}</em>
                <p>{result}</p>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              execute()
            }}
          >
            <em>❯</em>
            <input
              value={line}
              placeholder="Enter command"
              aria-label="Terminal command"
              spellCheck={false}
              maxLength={300}
              onChange={(e) => type(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                e.preventDefault()
                const next = Math.max(0, Math.min(history.length, cursor + (e.key === 'ArrowUp' ? -1 : 1)))
                change(next)
                type(history[next]?.command || '')
              }}
            />
            <button className="circle" aria-label="Execute command">
              <ArrowRight />
            </button>
          </form>
        </>
      )}
    </div>
  )
}

const tools = [
  { label: 'Knowledge graph', Icon: Waypoints },
  { label: 'Neural net', Icon: Network },
  { label: 'Terminal', Icon: TerminalIcon },
]
export default function Lab({
  open,
  tool,
  choose,
}: {
  open: (i: number) => void
  tool: number
  choose: (i: number) => void
}) {
  return (
    <section className="block" id="lab">
      <Heading id="03" title="Interactive lab" />
      <div className="lab-tools">
        {tools.map(({ label, Icon }, i) => (
          <button key={label} onClick={() => choose(i)} aria-pressed={tool === i}>
            <Icon size={17} />
            {label}
          </button>
        ))}
      </div>
      <div className="lab-body" key={tool}>
        {tool === 0 ? <Graph open={open} /> : tool === 1 ? <Classifier /> : <Terminal open={open} />}
      </div>
      <Link prefetch={false} className="play-entry" href="/playground"><span className="mono"><em>20</em> / Experiments</span><span>Explore the Playground</span><ArrowRight/></Link>
    </section>
  )
}
