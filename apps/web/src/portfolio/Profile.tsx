import { Fragment, useState } from 'react'
import { ArrowUp, ArrowUpRight, Check, Copy, Download, Plus, Sparkles } from 'lucide-react'
import { roles, email, github, linkedin, resume, detailed, honors } from './content'
import Story from './Story'
import Invitation from './Invitation'
import { Heading } from './Work'

export function Experience() {
  const [active, change] = useState(0)
  return (
    <section id="experience">
      <div className="block">
        <Heading id="02" title="Experience" />
        {roles.map((role, i) => (
          <Fragment key={role.name}>
            <article className="role reveal">
              <button
                className="wide"
                onClick={() => change(active === i ? -1 : i)}
                aria-controls={'role' + i}
                aria-expanded={i === active}
              >
                <span className="mono">{role.date}</span>
                <span>{role.name}</span>
                <small>{role.position}</small>
                <Plus />
              </button>
              <div className="role-body" id={'role' + i} aria-hidden={i !== active}>
                <div>
                  <div className="role-data">
                    <span className="mono">{role.location}</span>
                    <div>
                      <p>{role.summary}</p>
                      <p>{role.detail}</p>
                      <small>{role.stack}</small>
                    </div>
                    <div className="metric">
                      <strong>{role.metric}</strong>
                      <span>{role.unit}</span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          {i === 0 && <Invitation />}
          </Fragment>
        ))}
        <div className="actions">
          <a className="pill solid" href={resume} download>
            Résumé <Download />
          </a>
          <a className="text-link" href={detailed} target="_blank" rel="noreferrer">
            Full CV <ArrowUpRight size={18} />
          </a>
        </div>
      </div>
      <Story />
    </section>
  )
}

export function About({ ask }: { ask: () => void }) {
  return (
    <section className="block" id="about">
      <Heading id="04" title="About me" />
      <div className="bio reveal">
        <p>
          I’m Shashwat, an AI engineer at <span>Turgon AI</span> based in <span>New Delhi</span>. I like
          problems where the math meets a messy real-world constraint.
        </p>
        <div>
          <p>
            At IIT Delhi, I studied Mathematics and Computing. My research took me from ranking football teams
            to forecasting revenue. Today I work on a different kind of prediction problem. How do you know
            when an AI agent has actually done its job?
          </p>
          <p>
            Away from my editor, I’m usually reading about space tech, planning a trip or playing poker with
            friends.
          </p>
          <button className="text-link" onClick={ask}>
            <Sparkles className="accent" size={18} /> Ask AI about me
          </button>
        </div>
      </div>
      <details className="education">
        <summary>
          Education &amp; distinctions <Plus size={20} />
        </summary>
        <p>B.Tech. in Mathematics and Computing, IIT Delhi · 2021–2025</p>
        <p>{honors.replace('He ', 'I ')}</p>
      </details>
    </section>
  )
}

export function Contact() {
  const [status, set] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      set('Copied')
    } catch {
      set('Select the address to copy it')
    }
    setTimeout(() => set(''), 2600)
  }
  return (
    <footer id="contact">
      <p className="mono eyebrow">
        <i /> Contact
      </p>
      <h2 className="reveal">
        <a href={'mailto:' + email}>
          Get in touch
          <ArrowUpRight />
        </a>
      </h2>
      <div className="mail">
        <a href={'mailto:' + email}>{email}</a>
        <button aria-label="Copy email" className="circle" onClick={copy}>
          {status === 'Copied' ? <Check /> : <Copy />}
        </button>
        <small role="status">{status}</small>
      </div>
      <div className="foot">
        <span className="mono">© {new Date().getFullYear()} Shashwat Raj</span>
        <div>
          <a href={github}>
            GitHub <ArrowUpRight />
          </a>
          <a href={linkedin}>
            LinkedIn <ArrowUpRight />
          </a>
          <a
            href={
              'https://calendar.google.com/calendar/render?action=TEMPLATE&text=Meeting+with+Shashwat+Raj&add=' +
              email
            }
          >
            Schedule <ArrowUpRight />
          </a>
        </div>
        <a href="#home" className="circle" aria-label="Back to top">
          <ArrowUp />
        </a>
      </div>
    </footer>
  )
}
