import { useEffect, useState } from 'react'

export function useGemini() {
  const [available, set] = useState<boolean | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/assistant', { signal: controller.signal, cache: 'no-store' })
      .then((response) => response.json())
      .then(({ enabled }) => set(enabled === true))
      .catch(() => {
        if (!controller.signal.aborted) set(false)
      })
    return () => controller.abort()
  }, [])
  return available
}

export async function generate(
  body: { mode: 'chat' | 'plan'; message: string; previous?: string },
  signal: AbortSignal,
) {
  const response = await fetch('/api/assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (response.status === 429) throw new Error('quota')
  if (!response.ok) throw new Error('Generation unavailable')
  return response.json()
}
