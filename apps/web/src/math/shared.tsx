import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
export type Mode = 'experience' | 'explore' | 'understand'
export type ChapterProps = { mode: Mode; paused: boolean }
export const ControlTarget = createContext<HTMLDivElement | null>(null)
export function Controls({ children }: { children: ReactNode }) {
  const node = useContext(ControlTarget)
  return node ? createPortal(children, node) : null
}

export const GuideTarget = createContext<HTMLElement | null>(null)
