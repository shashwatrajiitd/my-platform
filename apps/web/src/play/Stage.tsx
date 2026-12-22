import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'
const experiments: Record<string, ComponentType> = {
  lens: dynamic(() => import('./Space').then((m) => m.Lens)),
  orbit: dynamic(() => import('./Motion').then((m) => m.Orbit)),
  frames: dynamic(() => import('./Film').then((m) => m.Frames)),
  pool: dynamic(() => import('./Water')),
  garden: dynamic(() => import('./Draw').then((m) => m.Garden)),
  silk: dynamic(() => import('./Draw').then((m) => m.Silk)),
  dock: dynamic(() => import('./Motion').then((m) => m.Dock)),
  styles: dynamic(() => import('./Motion').then((m) => m.Styles)),
  type: dynamic(() => import('./Motion').then((m) => m.Type)),
  cinema: dynamic(() => import('./Film').then((m) => m.Cinema)),
  museum: dynamic(() => import('./Space').then((m) => m.Museum)),
  synth: dynamic(() => import('./Synth')),
  director: dynamic(() => import('./Director')),
  earth: dynamic(() => import('./Earth')),
  relay: dynamic(() => import('./Game')),
  prism: dynamic(() => import('./Motion').then((m) => m.Prism)),
  engine: dynamic(() => import('./Engine')),
  board: dynamic(() => import('./Board')),
  state: dynamic(() => import('./Systems').then((m) => m.State)),
  pen: dynamic(() => import('./Systems').then((m) => m.Pen)),
}
export default function Stage({ slug }: { slug: string }) {
  const Demo = experiments[slug]
  return <Demo />
}
