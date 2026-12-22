import type { Metadata } from 'next'
import Passage from '@/physics/Passage'
import './universe.css'
export const metadata: Metadata = {
  title: 'The Beauty of the Universe — Shashwat Raj',
  description: 'An exploration of the mathematical structures and physical laws that shape reality.',
  alternates: { canonical: '/universe' },
}
export default function Universe() {
  return <Passage />
}
