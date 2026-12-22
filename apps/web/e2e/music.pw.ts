import { expect, test, type Page } from '@playwright/test'

const score = '/assets/audio/afterlight.mp3'
const ambient = (page: Page) => page.getByRole('button', { name: 'Ambient sound', exact: true })

// Observe the real signal after the gain ramp without substituting a fake audio device.
async function playback(page: Page) {
  return page.evaluate(() => {
    const meter = Reflect.get(window, 'scoreMeter') as AnalyserNode | undefined
    if (!meter) return 'idle'
    if (meter.context.state !== 'running') return meter.context.state
    const samples = new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(samples)
    return samples.some((value) => Math.abs(value) > 0.0001) ? 'audible' : 'silent'
  })
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  await page.addInitScript(() => {
    const create = AudioContext.prototype.createAnalyser
    AudioContext.prototype.createAnalyser = function () {
      const meter = create.call(this)
      Object.assign(window, { scoreMeter: meter })
      return meter
    }
  })
})

test('the score loads on demand, continues into Physics, fades out and resumes', async ({ page }) => {
  let requested = false
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === score) requested = true
  })
  await page.goto('/')
  const sound = page.getByRole('button', { name: 'Sound', exact: true })
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  expect(requested).toBe(false)
  expect(await playback(page)).toBe('idle')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => playback(page), { timeout: 12000 }).toBe('audible')
  expect(requested).toBe(true)

  const context = await page.evaluateHandle(() => Reflect.get(window, 'scoreMeter').context)
  await page.locator('#physics a[href="/physics"]').click()
  await expect(page).toHaveURL('/physics')
  const toggle = ambient(page)
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(await context.evaluate((ctx) => ctx === Reflect.get(window, 'scoreMeter').context)).toBe(true)
  await expect.poll(() => playback(page)).toBe('audible')

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(() => playback(page)).toBe('suspended')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => playback(page)).toBe('audible')
  await toggle.click()
})

test('gallery buttons start muted and a quick second click cancels playback', async ({ page }) => {
  for (const route of ['/mathematics', '/physics', '/universe', '/playground']) {
    await test.step(route, async () => {
      await page.goto(route)
      const toggle = ambient(page)
      await expect(toggle).toBeInViewport()
      await expect(toggle).toHaveAttribute('aria-pressed', 'false')
      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-pressed', 'true')
      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-pressed', 'false')
      await expect.poll(() => playback(page)).toBe('suspended')
    })
  }
})
