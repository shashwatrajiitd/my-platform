import { expect, test } from '@playwright/test'
import { chapters } from '../src/math/chapters'
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})

test('the portfolio entrance leads to six accessible sculptures and chapter posters', async ({ page }) => {
  await page.goto('/')
  const entry = page.locator('.math-entry a')
  await expect(entry).toHaveAttribute('href', '/mathematics')
  await entry.click()
  await expect(page.locator('.mx-intro h1')).toHaveText(/Beauty of\s*Mathematics/)
  await expect(page.locator('.mx-targets a')).toHaveCount(6)
  await expect(page.locator('.mx-cosmos canvas')).toBeVisible()
  await page.getByRole('link', { name: 'Explore the collection' }).click()
  await expect(page.locator('.mx-collection h2')).toBeInViewport()
  for (const [i, ch] of chapters.entries()) {
    const image = page.locator('.mx-shot img').nth(i)
    await image.scrollIntoViewIfNeeded()
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(1000)
    await expect(page.locator('.mx-targets a').nth(i)).toHaveAttribute('href', '#' + ch.slug)
  }
  await page.locator('.mx-ratings summary').click()
  await expect(page.locator('.mx-ratings tbody tr')).toHaveCount(6)
  await page.locator('a[href="#top"]').click()
  await expect(page.locator('.mx-intro h1')).toBeInViewport()
  await page.getByRole('link', { name: 'Enter Order', exact: true }).click()
  await expect(page.locator('.order-dock')).toBeVisible()
  await page.getByRole('link', { name: 'All chapters', exact: true }).click()
  await expect(page.locator('.mx-collection h2')).toBeInViewport()
})
test('smooth scrolling leaves chapter and mode routes to the gallery', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/mathematics')
  await page.getByRole('link', { name: 'Explore the collection' }).click()
  await expect(page.locator('.mx-collection h2')).toBeInViewport()
  await page.locator('.mx-plates a[href="#order/understand"]').click()
  await page.locator('.mx-update summary').click()
  await expect(page.locator('.mx-update p').last()).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight))
    .toBeLessThanOrEqual(1)
  await expect(page.locator('.mx-bar')).toBeInViewport({ ratio: 0.95 })
  await page.getByRole('link', { name: 'All chapters', exact: true }).click()
  await expect(page.locator('.mx-collection h2')).toBeInViewport()
})

test('Sketchbook opens all twelve interactive studies in sequence', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/mathematics#collection')
  await page.getByText('Open sketchbook').click()
  const picker = page.getByLabel('Choose a study')
  await expect(picker.locator('option')).toHaveCount(12)
  for (let i = 1; i <= 12; i++) {
    await expect(picker).toHaveValue(String(i))
    const title = await picker.locator('option:checked').textContent()
    await expect(page.locator('.mx-band h1')).toHaveText(title!.split(' · ')[1])
    await expect(page.locator('.math-canvas')).toBeVisible()
    const controls = page.locator('.mx-study')
    await expect(controls.locator('small').first()).toBeVisible()
    await expect(controls.locator('button, input, select').first()).toBeVisible()
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
      .toBeLessThanOrEqual(1)
    await page.getByRole('link', { name: 'Next sketch' }).click()
  }
  await expect(picker).toHaveValue('1')
  await page.getByRole('link', { name: 'Previous sketch' }).click()
  await expect(picker).toHaveValue('12')
  await page.getByRole('link', { name: 'Close sketchbook' }).click()
  await expect(page.locator('.mx-collection')).toBeVisible()
})
