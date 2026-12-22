import { test, expect } from '@playwright/test'
import { connections } from '../src/physics/connections'
import { studies } from '../src/physics/studies'
import { physicsChapters } from '../src/physics/chapters'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
})

test('project covers show the evidence used in the interactive walkthroughs', async ({ page }) => {
  await page.goto('/')
  const cards = page.locator('.study .work-preview')
  await expect(cards).toHaveCount(3)
  for (const [i, text] of [
    'ORBITAL MOTION',
    '80 ms detection latency.',
    'customer_id → account_id',
  ].entries()) {
    const card = cards.nth(i)
    await expect(card).toContainText(text)
    await expect(card.locator('svg')).toBeVisible()
    await card.click()
    const reel = page.locator('.reel .work-preview')
    await expect(reel).toBeVisible()
    const r = await reel.boundingBox(),
      sub = await page.locator('.reel-sub h4').boundingBox()
    expect(r!.y + r!.height).toBeLessThan(sub!.y)
    await page.keyboard.press('Escape')
  }
})
test('physics entrance, collection posters, ratings and chapter links', async ({ page }) => {
  await page.goto('/')
  await page.locator('#physics a[href="/physics"]').click()
  await expect(page.locator('.mx-intro h1')).toContainText(/The Fabric\s*of Reality/)
  await expect(page.locator('canvas.ph-vista')).toBeVisible()
  await page.getByRole('link', { name: 'Explore the collection' }).click()
  const articles = page.locator('.mx-plate')
  await expect(articles).toHaveCount(6)
  for (const [i, chapter] of physicsChapters.entries()) {
    const article = articles.nth(i)
    await article.scrollIntoViewIfNeeded()
    await expect(article).toContainText(chapter.subject)
    await expect
      .poll(() => article.locator('img').evaluate((e: HTMLImageElement) => e.naturalWidth))
      .toBeGreaterThan(1000)
    for (const mode of ['experience', 'explore', 'understand']) {
      await expect(article.locator('a[href="#' + chapter.slug + '/' + mode + '"]')).toBeVisible()
    }
  }
  await page.getByText('Curator’s notes').click()
  await expect(page.locator('.mx-ratings tbody tr')).toHaveCount(6)
  await page.locator('.mx-beyond a[href="/mathematics"]').click()
  await expect(page.locator('.mx-intro h1')).toHaveText(/Beauty of\s*Mathematics/)
})
test('all six cinematic connections scrub and end at the working neural network', async ({ page }) => {
  await page.goto('/universe')
  const slider = page.getByLabel('Transformation')
  await expect(page.locator('.uv-stars')).toBeVisible()
  await page.getByRole('button', { name: 'Play journey' }).click()
  await expect.poll(() => slider.inputValue()).not.toBe('0')
  await page.getByRole('button', { name: 'Pause journey' }).click()
  for (const [i, [, a, b]] of connections.entries()) {
    if (i) await page.getByLabel('Next connection').click()
    await expect(page.locator('.uv-caption h2 a').first()).toHaveText(a)
    await expect(page.locator('.uv-caption h2 a').last()).toHaveText(b)
    await slider.press('End')
    await expect(slider).toHaveValue('1')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      1,
    )
  }
  await page.locator('.uv-caption h2 a').last().click()
  await expect(page.locator('#lab')).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Neural net', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
test('laboratory switches through fifteen interactive experiments and their modes', async ({ page }) => {
  test.setTimeout(100000)
  await page.goto('/physics#collection')
  await page.getByText('Open laboratory').click()
  const select = page.getByLabel('Choose an experiment')
  await expect(select.locator('option')).toHaveCount(15)
  for (const [j, [name, , , initial, min, , , options]] of studies.entries()) {
    await test.step(name, async () => {
      await expect(select).toHaveValue(String(j + 1))
      await expect(page.locator('.mx-band h1')).toHaveText(name)
      await expect(page.locator('canvas.math-canvas').first()).toBeVisible()
      await expect(page.locator('.math-caption').first()).not.toBeEmpty()
      await expect(page.locator('.math-caption').first()).not.toContainText('Preparing')
      await expect(page.locator('.katex-error')).toHaveCount(0)
      await expect(page.locator('.mx-panel .katex math')).toHaveCount(1)
      const slider = page.locator('.mx-panel input[type=range]').first()
      await expect(slider).toHaveValue(String(initial))
      await slider.press('Home')
      await expect(slider).toHaveValue(String(min))
      for (const name of options.slice(1)) {
        const btn = page.locator('.mx-panel').getByRole('button', { name, exact: true })
        await btn.click()
        await expect(btn).toHaveAttribute('aria-pressed', 'true')
      }
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
        .toBeLessThanOrEqual(1)
      await page.getByLabel('Next experiment').click()
    })
  }
  await expect(select).toHaveValue('1')
  await page.getByLabel('Previous experiment').click()
  await expect(select).toHaveValue('15')
  await page.getByLabel('Close laboratory').click()
  await expect(page.locator('.mx-collection')).toBeVisible()
})
