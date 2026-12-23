import type { Metadata } from 'next'
import Walkthrough from '@/walkthrough/Walkthrough'
import './walkthrough.css'

export const metadata: Metadata = {
  title: 'Walk through my work at Turgon — Shashwat Raj',
  description:
    'Take one fictional project from signed SOW to delivery, with a fleet of agents that learns from it.',
  alternates: { canonical: '/walkthrough' },
  robots: { index: false, follow: false },
}
export default function Page() {
  return <Walkthrough />
}
