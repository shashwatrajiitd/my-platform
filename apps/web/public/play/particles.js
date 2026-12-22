// Reuse a transferable buffer so only one worker frame can be in flight.
self.onmessage = ({ data: { buffer, t, count } }) => {
  const begin = performance.now()
  const positions = new Float32Array(buffer)
  for (let i = 0; i < count; i++) {
    const v = i / count
    const a = v * 180 + t * 0.3
    const r = Math.sin(v * 120 + t * 0.35) * 0.25 + 0.6
    const b = 2.399963 * i
    const size = (0.14 + 0.09 * Math.sin(v * 30 + t)) * Math.sin(i * 28)
    positions[2 * i] = r * Math.cos(a) + size * Math.sin(b)
    positions[2 * i + 1] = r * Math.sin(a) + size * Math.cos(b)
  }
  self.postMessage({ buffer, ms: performance.now() - begin }, [buffer])
}
