import Playground from '@/play/Playground'
import './play.css'
import './charts.css'

export const metadata = {
  title: 'Playground — Shashwat Raj',
  description: 'Twenty interactive studies in graphics, physics, sound, AI and web engineering.',
  alternates: { canonical: '/playground' },
}

export default function Page() {
  return <Playground />
}
