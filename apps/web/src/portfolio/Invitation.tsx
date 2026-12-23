'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import styles from './Invitation.module.css'

export default function Invitation() {
  const link = useRef<HTMLAnchorElement>(null)
  const [Signature, show] = useState<typeof import('./Signature').default>()
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        // The ordinary link remains usable even if the optional drawing fails.
        void import('./Signature').then((module) => show(() => module.default)).catch(() => {})
      },
      { rootMargin: '1100px 0px' },
    )
    observer.observe(link.current!)
    return () => observer.disconnect()
  }, [])
  return (
    <section className={styles.invitation} aria-labelledby="atlas-title" id="atlas">
      <div className={styles.copy}>
        <span className={'mono ' + styles.status}>Simulated run</span>
        <h3 id="atlas-title">Walk through my work at Turgon</h3>
        <p>Take one project from signed SOW to delivery, with a fleet of agents that learns from it.</p>
        <a className="pill solid" href="/walkthrough?signed=1" ref={link}>
          Sign the SOW <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      <figure className={styles.figure}>
        {Signature ? (
          <Signature link={link} />
        ) : (
          <div aria-hidden="true" className={styles.page} style={{ aspectRatio: '360/440' }} />
        )}
        <figcaption className="mono caption">
          <span>Fig. 02</span>
          <b /> The signature
        </figcaption>
      </figure>
    </section>
  )
}
