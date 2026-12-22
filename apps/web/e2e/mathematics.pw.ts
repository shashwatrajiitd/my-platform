import { expect, test, type Page } from '@playwright/test'
import { chapters } from '../src/math/chapters'

const control = (page: Page, name: string) =>
  page.locator('.math-controls').getByRole('button', { name, exact: true })

const mode = (page: Page, name: string) => page.locator('.mx-modes a[href$="/' + name + '"]')
const stage = (page: Page, n: number) => page.getByRole('button', { name: new RegExp('^Stage ' + n + ' ') })

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})

test('all six chapters keep Understand active and render math, reading guidance and video links', async ({
  page,
}) => {
  test.setTimeout(90000)
  await page.goto('/mathematics#infinity/understand')
  const videos = new Set<string>()
  for (const { slug, title, story } of chapters) {
    await test.step(title, async () => {
      await expect(page).toHaveURL('/mathematics#' + slug + '/understand')
      await expect(page.locator('.mx-band h1')).toHaveText(title)
      await expect(page.locator('.math-view canvas[aria-label]')).toBeVisible()
      await expect(mode(page, 'understand')).toHaveAttribute('aria-current', 'page')
      const lesson = page.locator('.mx-lesson')
      await expect(lesson.locator('h2')).toHaveText(story)
      await expect(lesson.locator('.mx-reading p')).not.toBeEmpty()
      await expect(lesson.locator('.mx-equation .katex').first()).toBeVisible()
      await expect(lesson.locator('.katex-error')).toHaveCount(0)
      await expect(lesson.locator('.mx-references a').first()).toHaveAttribute('href', /^https:\/\//)
      const video = lesson.locator('a.mx-watch')
      await expect(video).toHaveAttribute('target', '_blank')
      await expect(video).toHaveAttribute('href', /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/)
      videos.add((await video.getAttribute('href'))!)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(1)
      await page.getByRole('link', { name: /Next chapter/ }).click()
    })
  }
  expect(videos.size).toBe(6)
  await expect(page).toHaveURL('/mathematics#infinity/understand')
  await page.getByRole('link', { name: /Previous chapter/ }).click()
  await expect(page).toHaveURL('/mathematics#emergence/understand')
})

test('reduced motion, playback and the Mandelbrot, Julia and Mandelbulb controls', async ({ page }) => {
  await page.goto('/mathematics#infinity')
  await expect(mode(page, 'experience')).toHaveAttribute('aria-current', 'page')
  await expect(page.getByLabel('Ambient sound')).toHaveAttribute('aria-pressed', 'false')
  await page.getByLabel('Play motion').click()
  await page.getByLabel('Pause motion').click()
  await expect(page.getByLabel('Play motion')).toBeVisible()
  await page.getByLabel('Hide interface').click()
  await expect(page.locator('.mx-modes')).toBeHidden()
  await page.getByLabel('Show interface').click()
  await mode(page, 'explore').click()
  const caption = page.locator('.math-caption')
  await expect(caption).toContainText('Mandelbrot')
  await page.getByLabel('Boundary').selectOption({ label: 'Antenna' })
  await page.getByLabel('Zoom').press('ArrowRight')
  await control(page, 'Julia').click()
  await page.getByLabel('Real part').press('Home')
  await expect(caption).toContainText('Julia')
  await control(page, 'Mandelbulb').click()
  await expect(page.getByLabel('Fly in')).toBeVisible()
  await expect(caption).toContainText('Mandelbulb')
})

test('the prime sieve, image of a zero, terrain and explicit formula connect to their lessons', async ({
  page,
}) => {
  await page.goto('/mathematics#order/explore')
  const dock = page.locator('.order-dock')
  await control(page, 'Only primes').click()
  await expect(dock).toContainText('519 remaining')
  await stage(page, 2).click()
  await expect(control(page, 'Trace a diagonal')).toHaveAttribute('aria-pressed', 'true')
  await stage(page, 3).click()
  await page.getByLabel('Imaginary part t').press('End')
  await expect(dock).toContainText('16.134725')
  await control(page, 'Find the first zero').click()
  await expect(dock).toContainText('14.134725')
  await control(page, 'Complex plane').click()
  await control(page, 'Phase').click()
  await expect(control(page, 'Phase')).toHaveAttribute('aria-pressed', 'true')
  await stage(page, 4).click()
  await page.getByLabel('Tilt').press('Home')
  await stage(page, 5).click()
  await page.getByLabel('Known zero').selectOption('9')
  await stage(page, 6).click()
  await control(page, '256').click()
  await expect(dock).toContainText('256 pairs')
  await mode(page, 'understand').click()
  const formula = page.locator('.mx-lesson-steps button')
  await expect(formula).toHaveCount(6)
  await expect(formula.nth(5)).toHaveAttribute('aria-pressed', 'true')
  for (let n = 1; n <= 6; n++) {
    await formula.nth(n - 1).click()
    await expect(stage(page, n)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.mx-reading .katex math')).toHaveCount(1)
    await expect(page.locator('.mx-proof .katex').first()).toBeVisible()
    await expect(page.locator('.mx-lesson .katex-error')).toHaveCount(0)
  }
  await stage(page, 1).click()
  await expect(formula.first()).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.mx-proof h3')).toContainText('Cross out the composites')
  const update = page.locator('.mx-update')
  await expect(update.locator('summary')).toContainText('2026')
  await update.locator('summary').click()
  await expect(update.locator('p').last()).toBeVisible()
  await expect(update).toContainText('Lean')
  await expect(update.getByRole('link', { name: 'Clay Mathematics Institute' })).toHaveAttribute(
    'href',
    /^https:\/\/www\.claymath\.org\//,
  )
  await expect(update.getByRole('link', { name: 'OpenAI' })).toHaveAttribute(
    'href',
    /^https:\/\/github\.com\/openai\/math\//,
  )
})

test('Chaos switches attractors and exposes the adjustable pair of initial conditions', async ({ page }) => {
  await page.goto('/mathematics#chaos/explore')
  const select = page.getByLabel('Attractor')
  await expect(select.locator('option')).toHaveCount(6)
  await select.selectOption({ label: 'Rössler' })
  await control(page, 'Compare pair').click()
  await page.getByLabel('Separation').press('Home')
  await expect(page.getByLabel('Separation')).toHaveValue('-9')
  await control(page, 'Restart pair').click()
  await page.getByLabel('Play motion').click()
  await expect(page.locator('.math-caption')).toContainText('Δ')
  await page.getByLabel('Pause motion').click()
  await control(page, 'Particle field').click()
  await expect(page.getByLabel('Separation')).toHaveCount(0)
})

test('Fourier drawing, isolated components and opt-in audio that stops when paused', async ({ page }) => {
  await page.goto('/mathematics#harmony/explore')
  await control(page, 'Draw your own').click()
  const canvas = page.getByLabel('Fourier drawing surface')
  const caption = page.locator('.math-caption')
  await expect(caption).toContainText('Draw a continuous line')
  const bounds = (await canvas.boundingBox())!
  const move = (x: number, y: number) =>
    page.mouse.move(bounds.x + bounds.width * x, bounds.y + bounds.height * y, { steps: 6 })
  await move(0.28, 0.4)
  await page.mouse.down()
  await move(0.68, 0.4)
  await move(0.5, 0.7)
  await move(0.28, 0.4)
  await page.mouse.up()
  await expect(caption).toContainText('Your drawing')
  await page.getByLabel('Harmonics').press('Home')
  await expect(caption).toContainText('1 rotating circle')
  await page.getByLabel('Isolate a circle').selectOption('0')
  await expect(caption).toContainText('Frequency n =')
  await control(page, 'Time').click()
  await expect(caption).toContainText('Time domain')
  await control(page, 'Frequency').click()
  await page.getByLabel('Fundamental').press('End')
  await expect(page.getByLabel('Fundamental')).toHaveValue('440')
  await expect(control(page, 'Listen')).toBeDisabled()
  await page.getByLabel('Play motion').click()
  await control(page, 'Listen').click()
  await expect(control(page, 'Mute chord')).toHaveAttribute('aria-pressed', 'true')
  await page.getByLabel('Pause motion').click()
  await expect(control(page, 'Listen')).toBeDisabled()
})

test('Dimensions exposes each construction, all rotation planes and the hypersphere slice', async ({
  page,
}) => {
  await page.goto('/mathematics#dimensions/explore')
  await control(page, 'Build').click()
  await page.getByRole('slider', { name: /Dimensions/ }).press('End')
  await control(page, 'Tesseract').click()
  for (const label of ['XY', 'XZ', 'XW', 'YZ', 'YW', 'ZW']) {
    await control(page, label).click()
    await expect(page.getByLabel(label + ' angle')).toBeVisible()
  }
  await page.getByLabel('4D projection').selectOption('orthographic')
  await control(page, 'Hopf').click()
  await page.getByLabel('Circles').press('Home')
  await expect(page.locator('.math-caption')).toContainText('2 linked circles')
  await control(page, 'Klein').click()
  await expect(page.locator('.math-caption')).toContainText('Klein bottle')
  await control(page, 'Slice').click()
  await page.getByLabel('Slicing plane').press('End')
  await expect(page.locator('.math-caption')).toContainText('radius 0.00')
})

test('Emergence changes surfaces, seeds a pattern and restores the preset parameters', async ({ page }) => {
  await page.goto('/mathematics#emergence/explore')
  const select = page.getByRole('combobox', { name: 'Pattern' })
  await expect(select.locator('option')).toHaveCount(6)
  await select.selectOption({ label: 'Stripes' })
  const feed = page.getByLabel('Feed F', { exact: true })
  const preset = await feed.inputValue()
  await feed.press('Home')
  await expect(feed).not.toHaveValue(preset)
  await control(page, 'Single seed').click()
  await control(page, 'Plane').click()
  await control(page, 'Paint').click()
  await page.getByLabel('Reaction and diffusion').click()
  await control(page, 'Rotate').click()
  await expect(page.getByLabel('Brush radius')).toHaveCount(0)
  await control(page, 'Torus').click()
  await control(page, 'Sphere').click()
  await control(page, 'Reset pattern').click()
  await expect(feed).toHaveValue(preset)
  await expect(control(page, 'Sphere')).toHaveAttribute('aria-pressed', 'true')
})
