import type { Metadata } from 'next'
import Gallery from '@/math/Gallery'
import 'katex/dist/katex.min.css'
import './gallery.css'

export const metadata: Metadata = {
  title: 'Beauty of Mathematics — Shashwat Raj',
  description:
    'An interactive exploration of infinity, chaos, symmetry, and the hidden structures of our universe.',
  alternates: { canonical: '/mathematics' },
}
export default function Mathematics() {
  return <Gallery />
}
