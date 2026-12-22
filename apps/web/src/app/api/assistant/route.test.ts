import { afterEach, expect, it, vi } from 'vitest'
import { GET, POST } from './route'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function post(message: string, mode = 'chat', site = 'same-origin') {
  return POST(
    new Request('http://localhost/api/assistant', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'sec-fetch-site': site },
      body: JSON.stringify({ message, mode }),
    }),
  )
}
it('keeps keys server side, validates input and restricts cross-site use', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'private-value')
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  expect(await GET().json()).toEqual({ enabled: true })
  expect((await post('hello', 'chat', 'cross-site')).status).toBe(403)
  expect((await post('')).status).toBe(400)
  expect((await post('a'.repeat(551))).status).toBe(400)
  expect((await post('a'.repeat(121), 'plan')).status).toBe(400)
  expect(fetch).not.toHaveBeenCalled()
  vi.stubEnv('GEMINI_API_KEY', '')
  expect(await GET().json()).toEqual({ enabled: false })
  expect((await post('experience')).status).toBe(503)
})
it('only returns the validated answer and known source', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'private-value')
  const generate = (source: string) =>
    Response.json({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  answer: 'Turgon AI',
                  source,
                  extra: 'untrusted',
                }),
              },
            ],
          },
        },
      ],
    })
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValueOnce(generate('Experience')).mockResolvedValueOnce(generate('unknown')),
  )
  expect(await (await post('Where does he work?')).json()).toEqual({
    answer: 'Turgon AI',
    source: 'Experience',
  })
  expect((await post('Where does he work?')).status).toBe(502)
})
it('does not relay error messages from the provider', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'private-value')
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(new Response('private-value', { status: 429 })))
  const res = await post('Bayesian inference', 'plan')
  expect(res.status).toBe(429)
  expect(await res.text()).toBe('')
})
