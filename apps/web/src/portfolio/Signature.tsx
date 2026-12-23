'use client'

import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import styles from './Invitation.module.css'

const clamp = (x: number) => Math.min(1, Math.max(0, x))

export default function Signature({ link }: { link: RefObject<HTMLAnchorElement> }) {
  const paper = useRef<SVGSVGElement>(null)
  const strand = useRef<SVGPathElement>(null)
  const ink = useRef<SVGPathElement>(null)
  const drag = useRef<{ id: number; start: number; width: number; progress: number }>()
  const draw = useRef<(progress?: number) => void>(() => {})

  useEffect(() => {
    const page = paper.current!
    const path = ink.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let scroll = 0
    let frame = 0
    let points: number[][] | undefined
    function paint(progress = 0) {
      const t = motion.matches ? 1 : scroll + (1 - scroll) * progress
      const fold = clamp(t / 0.77)
      page.style.setProperty('--fold', String(fold))
      page.style.setProperty('--ink', String(progress))
      if (!motion.matches && fold < 1) {
        if (!points) {
          const length = path.getTotalLength()
          // Project the Neural Knot from field.ts directly into the paper's coordinates.
          points = Array.from({ length: 113 }, (_, i) => {
            const a = (i * Math.PI) / 56
            const point = path.getPointAtLength((i * length) / 112)
            return [
              180 + 117 * (Math.sin(a) + 2 * Math.sin(2 * a)),
              213 - 103 * (Math.cos(a) - 2 * Math.cos(2 * a)),
              point.x,
              point.y,
            ]
          })
        }
        strand.current!.setAttribute(
          'd',
          'M' +
            points
              .map(([x, y, u, v]) => (x + (u - x) * fold).toFixed(1) + ',' + (y + (v - y) * fold).toFixed(1))
              .join('L'),
        )
      }
      path.style.strokeDashoffset = String(1 - Math.max(progress, clamp((t - 0.66) * 1.5)))
    }
    draw.current = paint
    function update() {
      frame = 0
      const { top, height } = page.getBoundingClientRect()
      scroll = clamp((innerHeight * 0.65 - top) / (innerHeight * 0.45)) * 0.84
      if (height) paint(drag.current?.progress)
    }
    function queue() {
      if (!frame && !motion.matches) frame = requestAnimationFrame(update)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        update()
        window.addEventListener('scroll', queue, { passive: true })
      } else window.removeEventListener('scroll', queue)
    })
    observer.observe(page)
    motion.addEventListener('change', update)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      motion.removeEventListener('change', update)
    }
  }, [])

  return (
    <svg
      viewBox="0 0 360 440"
      ref={paper}
      className={styles.page}
      role="img"
      aria-label="Atlas statement of work. Drag across the paper or use Sign the SOW to open the walkthrough."
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = {
          id: e.pointerId,
          start: e.clientX,
          width: e.currentTarget.clientWidth,
          progress: 0,
        }
      }}
      onPointerMove={(e) => {
        const pen = drag.current
        if (pen?.id !== e.pointerId) return
        pen.progress = clamp(Math.abs(e.clientX - pen.start) / (0.52 * pen.width))
        draw.current(pen.progress)
      }}
      onPointerUp={(e) => {
        if (drag.current?.id !== e.pointerId) return
        const complete = drag.current.progress === 1
        drag.current = undefined
        if (complete) link.current?.click()
        else draw.current()
      }}
      onLostPointerCapture={() => {
        if (drag.current) {
          drag.current = undefined
          draw.current()
        }
      }}
    >
      <defs>
        <linearGradient id="atlas-paper" x2="90%" y2="100%">
          <stop stopColor="#c0aca0" />
          <stop offset=".38" stopColor="#fff6db" />
          <stop offset=".81" stopColor="#ead5b6" />
          <stop offset="1" stopColor="#b18d65" />
        </linearGradient>
        <path id="atlas-strand" ref={strand} />
      </defs>
      <g className={styles.knot} fill="none" stroke="currentColor">
        <use href="#atlas-strand" strokeWidth="8" opacity=".18" />
        <use href="#atlas-strand" strokeDasharray="1 5" strokeWidth="4" />
        <use href="#atlas-strand" transform="rotate(3 180 220)" />
        <use href="#atlas-strand" transform="rotate(-3 180 220)" stroke="#ffd99e" />
      </g>
      <path fill="#bf6631" d="M-5 16 351 -1 381 427 20 458Z" />
      <path fill="#977750" d="M-3 10 357 -1 371 433 12 449Z" />
      <path fill="url(#atlas-paper)" d="M0 0H360V440H0Z" />
      <g fill="#231b16" fontFamily="Georgia, serif">
        <text x="28" y="43" fontSize="22" fontWeight="bold">
          ✳ ATLAS
        </text>
        <text x="28" y="113" fontSize="36">
          Statement of work
        </text>
        <text x="28" y="171">
          Reconcile twenty years of orders.
        </text>
        <text x="28" y="224">
          Orders, billing and returns.
        </text>
        <text x="28" y="274">
          One revenue figure by Friday.
        </text>
      </g>
      <g fontFamily="Plex, monospace" fontSize="9" fill="#8b4224">
        <text x="266" y="40">
          SOW / 001
        </text>
        <text x="28" y="149">
          01 / SCOPE
        </text>
        <text x="28" y="203">
          02 / SYSTEMS
        </text>
        <text x="28" y="253">
          03 / OUTCOME
        </text>
        <text x="28" y="411">
          SIGNED FOR ATLAS
        </text>
        <text x="285" y="411">
          01 / 01
        </text>
      </g>
      <path d="M28 61H332 M28 287H332 M28 383H332" stroke="#6a442f" strokeWidth=".6" />
      <use href="#atlas-strand" className={styles.stroke} fill="none" stroke="#f75f24" strokeWidth="2" />
      <path
        ref={ink}
        fill="none"
        stroke="#231b16"
        strokeWidth="4"
        strokeLinecap="round"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset="1"
        d="M44 364 C80 351 130 291 101 309 C80 325 55 388 111 345 Q145 315 111 345 C155 366 197 291 177 316 S138 339 156 346 C194 359 181 371 210 338 Q214 354 219 348 T238 347 Q248 353 284 340 C235 342 48 399 123 372 L316 338"
      />
      <g className={styles.hint}>
        <text x="244" y="355" fontFamily="Plex, monospace" fontSize="15" fill="#843818">
          DRAG
        </text>
        <path d="M291 350h25m-6-6 6 6-6 6m-13-12-6 6 6 6" stroke="#843818" strokeWidth="1.6" fill="none" />
      </g>
    </svg>
  )
}
