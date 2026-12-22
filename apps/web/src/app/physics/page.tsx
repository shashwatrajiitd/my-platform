import type { Metadata } from 'next'
import Gallery from '@/math/Gallery'
import 'katex/dist/katex.min.css'
import '../mathematics/gallery.css'
import './physics.css'

export const metadata: Metadata = {
  title: 'The Fabric of Reality — Physics by Shashwat Raj',
  description: 'Six interactive physics stories, from individual electrons to the cosmic web.',
  alternates: { canonical: '/physics' },
}
export default function Physics() {
  return <Gallery physics />
}
