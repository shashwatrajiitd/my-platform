import { useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Formula } from '../math/Formula'
import { ArrowUpRight } from 'lucide-react'

import { GuideTarget } from '../math/shared'
export function Guide({ children }: { children: ReactNode }) {
  const el = useContext(GuideTarget)
  return el ? createPortal(<div className="mx-lesson ph-guide">{children}</div>, el) : null
}
export function Fact({
  title,
  equation,
  children,
}: {
  title: string
  equation?: string
  children: ReactNode
}) {
  return (
    <section className="mx-proof">
      <h3>{title}</h3>
      <div className="ph-text">{children}</div>
      {equation && <Formula source={equation} />}
    </section>
  )
}
export function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="ph-source" target="_blank" rel="noreferrer">
      <span>{children}</span>
      <ArrowUpRight size={16} />
    </a>
  )
}
