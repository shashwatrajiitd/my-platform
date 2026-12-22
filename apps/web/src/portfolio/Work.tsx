import Reel from './Reel'
import { useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Plus, Play } from 'lucide-react'
import Storyboard from './Storyboard'
import { archive, github, projects } from './content'

import ProjectPreview from './ProjectPreview'

export function Heading({ id, title }: { id: string; title: string }) {
  return (
    <div className="heading reveal">
      <h2>
        {title}
        <em>.</em>
      </h2>
      <span className="mono">[ {id} ]</span>
    </div>
  )
}

export function Work({ open }: { open: (index: number) => void }) {
  const [expanded, expand] = useState(false)

  return (
    <section className="block" id="work">
      <Heading id="01" title="Selected work" />
      <div className="studies">
        {projects.map((project, index) => (
          <article className="study reveal" key={project.name}>
            <button className="art" aria-label={'Open ' + project.name} onClick={() => open(index)}>
              <ProjectPreview index={index} />
            </button>
            <div className="study-copy">
              <p className="mono">
                {project.category} <em>/</em> {project.year}
              </p>
              <h3>{project.name}</h3>
              <p>{project.summary}</p>
              <button className="text-link" onClick={() => open(index)}>
                View project <ArrowUpRight size={18} />
              </button>
            </div>
          </article>
        ))}
      </div>
      <button
        className="wide"
        aria-expanded={expanded}
        aria-controls="archive"
        onClick={() => expand(!expanded)}
      >
        <span>
          Project archive <sup className="mono">08</sup>
        </span>
        <Plus />
      </button>
      <div id="archive" hidden={!expanded}>
        {archive.map(([name, summary, slug], index) => (
          <div className="archive-row" key={slug}>
            <a href={github + '/' + slug} target="_blank" rel="noreferrer">
              <strong>{name}</strong>
              <span>{summary}</span>
              <ArrowUpRight size={19} />
            </a>
            <button
              className="pill"
              onClick={() => open(projects.length + index)}
              aria-label={'Play ' + name + ' story'}
            >
              Play story <Play size={14} />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

export function CaseStudy({ index, open }: { index: number; open: (index: number) => void }) {
  const [step, setStep] = useState(0)
  const project = projects[index]
  return (
    <article className="case">
      <Reel index={index} step={step} change={setStep} />
      <div className="case-copy">
        <p className="mono accent">
          {project.category} / {project.year}
        </p>
        <h2>{project.name}</h2>
        <h3>{project.question}</h3>
        <p>{project.story}</p>
        <div className="steps">
          {project.steps.map(([title], i) => (
            <button key={title} onClick={() => setStep(i)} aria-pressed={step === i}>
              {title}
            </button>
          ))}
        </div>
        <p key={step} aria-live="polite">
          {project.steps[step][1]}
        </p>
        <small>{project.stack}</small>
        {index === 0 && <Storyboard />}
        <div className="actions">
          {project.repo ? (
            <a className="pill" target="_blank" rel="noreferrer" href={github + '/' + project.repo}>
              GitHub <ArrowUpRight />
            </a>
          ) : (
            <a className="pill" href="#contact">
              Contact <ArrowDown />
            </a>
          )}
          <button className="pill solid" onClick={() => open((index + 1) % projects.length)}>
            Next project <ArrowRight />
          </button>
        </div>
      </div>
    </article>
  )
}
