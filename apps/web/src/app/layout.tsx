import { MusicProvider } from '../audio/Music'
import type { Metadata } from 'next'
import '../styles/portfolio.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://www.shashwatraj.in'),
  title: 'Shashwat Raj — AI Engineer',
  description:
    'AI engineer at Turgon AI in New Delhi. Explore my agent infrastructure, evaluation systems, generative tools and interactive machine learning experiments.',
  alternates: { canonical: '/' },
  openGraph: { type: 'website', images: ['/scenes/cover.webp'] },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MusicProvider>{children}</MusicProvider>
      </body>
    </html>
  )
}
