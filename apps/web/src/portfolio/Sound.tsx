import { MusicButton } from '../audio/Music'

export default function Sound() {
  return (
    <MusicButton className="sound">
      {[6, 14, 22, 11, 18, 7].map((h, i) => (
        <i key={h} style={{ height: h, animationDelay: -i * 0.34 + 's' }} />
      ))}
    </MusicButton>
  )
}
