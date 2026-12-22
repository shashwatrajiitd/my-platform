'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Command, Menu, Search, X } from 'lucide-react'
import Hero, { Studio } from './Hero'
import { Work, CaseStudy } from './Work'
import { Experience, About, Contact } from './Profile'
import Assistant from './Assistant'
import Sound from './Sound'
import Lab from './Lab'
import dynamic from 'next/dynamic'
import { resume, projects, archive } from './content'

const ArchiveStory = dynamic(() => import('./ArchiveStory'))

function Logo() {
  return (
    <a href="#home" aria-label="Shashwat Raj home" className="logo">
      <svg viewBox="0 0 51 28" width="50" fill="currentColor" aria-hidden="true">
        <path d="M27 0H12C3 0 -1 11 7 15L16 19Q20 22 14 22H2L0 28H15C26 28 29 16 20 13L11 9Q8 6 14 6H25ZM29 0H42C54 0 53 15 42 18L49 28H40L31 14H37C44 14 46 6 40 6H27ZM27 10L21 28H28L32 17Z" />
      </svg>
    </a>
  )
}

const navigation = ['Work', 'Experience', 'Lab', 'About']
type Panel = 'Ask AI' | 'Menu' | 'Sculpture studio' | number | null

function MenuPanel({ show, choose }: { show: (p: Panel) => void; choose: (i: number) => void }) {
  const [filter, setFilter] = useState('')
  const options = [
    ...[...navigation, 'Contact'].map((label) => ({ label, href: '#' + label.toLowerCase() })),
    { label: 'Beauty of Mathematics · Interactive gallery', href: '/mathematics' },
    { label: 'The Fabric of Reality · Physics', href: '/physics' },
    { label: 'The Beauty of the Universe · Connections', href: '/universe' },
    { label: 'Playground · 20 experiments', href: '/playground' },
    { label: 'Ask AI', action: () => show('Ask AI') },
    { label: 'Sculpture studio', action: () => show('Sculpture studio') },
    ...['Knowledge graph', 'Train a neural net', 'Terminal'].map((label, i) => ({
      label,
      action: () => choose(i),
      href: '#lab',
    })),
    { label: 'Résumé', href: resume },
    ...projects.map(({ name }, i) => ({ label: name, action: () => show(i) })),
  ] as { label: string; href?: string; action?: () => void }[]
  const result = options.filter((o) =>
    o.label.toLowerCase().includes(filter.toLowerCase().replace('resume', 'résumé')),
  )
  return (
    <div
      className="menu"
      onKeyDown={(e) => {
        const items = [...e.currentTarget.querySelectorAll<HTMLElement>('input,a,button')]
        const pos = items.indexOf(e.target as HTMLElement)
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault()
          items[(pos + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus()
        }
        if (e.key === 'Enter' && pos === 0) items[1]?.click()
      }}
    >
      <div className="search">
        <Search size={19} />
        <input
          data-focus
          aria-label="Search portfolio"
          placeholder="Go to…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>
      <div className="prompts">
        {!result.length && <p>No matches</p>}
        {result.map(({ label, href, action }) =>
          href?.startsWith('/') && href !== resume ? (
            <Link key={label} href={href} prefetch={false}>
              {label}
              <ArrowRight size={18} />
            </Link>
          ) : href ? (
            <a key={label} href={href} download={href === resume} onClick={action}>
              {label}
              <ArrowRight size={18} />
            </a>
          ) : (
            <button key={label} onClick={action}>
              {label}
              <ArrowRight size={18} />
            </button>
          ),
        )}
      </div>
    </div>
  )
}

function useChoreography() {
  const [active, change] = useState('')
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.remove('waiting')
            observer.unobserve(entry.target)
          }
      },
      { rootMargin: '0px 0px -4%' },
    )
    if (!motion.matches)
      document.querySelectorAll('.reveal').forEach((el) => {
        if (el.getBoundingClientRect().top > innerHeight) el.classList.add('waiting')
        observer.observe(el)
      })
    const sections = [...document.querySelectorAll('main>section,footer')]
    const bar = document.querySelector('header')!
    function progress() {
      let current = ''
      for (const section of sections)
        if (section.getBoundingClientRect().top < innerHeight * 0.38) current = section.id
      change(current)
      bar.classList.toggle('compact', scrollY > 60)
      bar.style.setProperty(
        '--progress',
        String(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)),
      )
    }
    progress()
    // Pull controls gently toward the pointer. Native focus rings stay in place.
    function magnet(event: PointerEvent) {
      if (motion.matches || event.pointerType !== 'mouse') return
      const el = (event.target as Element).closest<HTMLElement>('.pill,.circle')
      if (!el) return
      const rect = el.getBoundingClientRect()
      el.style.transform =
        'translate(' +
        (event.clientX - rect.left - rect.width / 2) * 0.13 +
        'px,' +
        (event.clientY - rect.top - rect.height / 2) * 0.18 +
        'px)'
      el.onpointerleave = () => {
        el.style.transform = ''
      }
    }
    window.addEventListener('scroll', progress, { passive: true })
    window.addEventListener('pointermove', magnet)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', progress)
      window.removeEventListener('pointermove', magnet)
    }
  }, [])
  return active
}

export default function Portfolio() {
  const active = useChoreography()
  const [panel, show] = useState<Panel>(null)
  const [tool, choose] = useState(0)
  const [index, select] = useState(0)
  const modal = useRef<HTMLDialogElement>(null)
  const ask = () => show('Ask AI')
  const studio = () => show('Sculpture studio')
  useEffect(() => {
    if (location.hash === '#lab' && new URLSearchParams(location.search).get('tool') === 'neural') choose(1)
    function hotkey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        show((prev) => (prev === 'Menu' ? null : 'Menu'))
      }
    }
    window.addEventListener('keydown', hotkey)
    return () => window.removeEventListener('keydown', hotkey)
  }, [])
  useEffect(() => {
    const dialog = modal.current!
    if (panel === null) {
      dialog.close()
      return
    }
    dialog.showModal()
    dialog.scrollTop = 0
    dialog.querySelector<HTMLElement>('[data-focus],.close')?.focus({ preventScroll: true })
  }, [panel])
  return (
    <>
      <a className="skip" href="#work">
        Skip to projects
      </a>
      <header>
        <Logo />
        <nav>
          {navigation.map((item) => (
            <a
              key={item}
              aria-current={active === item.toLowerCase() ? 'location' : undefined}
              href={'#' + item.toLowerCase()}
            >
              {item}
            </a>
          ))}
          <Link prefetch={false} className="play-nav" href="/mathematics">
            Mathematics <ArrowUpRight size={13} />
          </Link>
          <Link prefetch={false} className="play-nav" href="/physics">
            Physics <ArrowUpRight size={13} />
          </Link>
          <Link prefetch={false} className="play-nav" href="/playground">
            Playground <ArrowUpRight size={13} />
          </Link>
        </nav>
        <div className="tools">
          <Sound />
          <a className="pill" href="#contact">
            Get in touch <ArrowUpRight />
          </a>
          <button className="mobile-menu" onClick={() => show('Menu')} aria-label="Open menu">
            <Menu />
          </button>
        </div>
      </header>
      <main>
        <Hero ask={ask} studio={studio} index={index} select={select} suspended={panel !== null} />
        <Work open={show} />
        <Experience />
        <Lab open={show} choose={choose} tool={tool} />
        <section className="math-entry reveal" id="mathematics">
          <Link prefetch={false} href="/mathematics">
            <p className="mono">Part I　 /　 Mathematics</p>
            <h2>
              Beauty <i>of</i>
              <br />
              Mathematics
            </h2>
            <span className="pill">
              Enter the gallery <ArrowUpRight />
            </span>
          </Link>
        </section>
        <section id="physics" className="physics-entry reveal">
          <Link prefetch={false} href="/physics">
            <p className="mono">Part II　 /　 Physics</p>
            <h2>
              The Fabric
              <br />
              <i>of</i> Reality
            </h2>
            <span className="pill">
              Enter the gallery <ArrowUpRight />
            </span>
          </Link>
          <Link prefetch={false} className="cosmic-link" href="/universe">
            <span>The Beauty of the Universe</span>
            <span>
              Mathematics, physics and AI <ArrowUpRight size={19} />
            </span>
          </Link>
        </section>
        <About ask={ask} />
      </main>
      <Contact />
      <button
        className="shortcut mono"
        onClick={() => show('Menu')}
        aria-label="Command menu"
        aria-keyshortcuts="Meta+k Control+k"
      >
        <Command size={14} /> K
      </button>
      <dialog
        ref={modal}
        aria-label={
          typeof panel === 'number'
            ? (projects[panel]?.name ?? archive[panel - projects.length][0])
            : panel || 'Portfolio'
        }
        className={typeof panel === 'number' || panel === 'Sculpture studio' ? 'full' : ''}
        onCancel={() => show(null)}
        onClick={(e) => {
          const backdrop = e.target === modal.current && !e.currentTarget.classList.contains('full')
          if (backdrop || (e.target as Element).closest('a[href^="#"]')) show(null)
        }}
      >
        <div className="panel" key={panel}>
          {panel === 'Menu' && <MenuPanel show={show} choose={choose} />}
          {panel === 'Ask AI' && <Assistant />}
          {panel === 'Sculpture studio' && <Studio index={index} select={select} />}
          {typeof panel === 'number' &&
            (panel < projects.length ? (
              <CaseStudy index={panel} open={show} />
            ) : (
              <ArchiveStory index={panel - projects.length} open={(i) => show(projects.length + i)} />
            ))}
          <button className="circle close" aria-label="Close" onClick={() => show(null)}>
            <X />
          </button>
        </div>
      </dialog>
    </>
  )
}
