import { expect, test } from '@playwright/test'
import { archive } from '../src/portfolio/content'

test('field notes and effect links are searchable', async ({ page }) => {
  await page.goto('/playground')
  await page.getByText('Concept index').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('article')).toHaveCount(404)
  await dialog.locator('input').fill('Neural Radiance Fields')
  await expect(dialog.locator('article').first()).toContainText('NeRF')
  await dialog.locator('input').clear()
  await dialog.getByText('22 live effects').click()
  await expect(dialog.locator('article')).toHaveCount(22)
  await dialog.locator('input').fill('Gaussian splatting')
  await expect(dialog.locator('article')).toHaveCount(1)
  await dialog.getByText('Open experiment').click()
  await expect(page).toHaveURL(/#museum$/)
  await page.getByText('Field notes').click()
  await expect(page.getByRole('dialog').locator('article')).toHaveCount(16)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
test('all charts share the same workflow selector', async ({ page }) => {
  await page.goto('/playground#earth')
  await page.getByRole('button', { name: 'Charts' }).click()
  for (const name of ['Heatmap', 'Treemap', 'Scatter', 'Sankey']) {
    const button = page.getByRole('button', { name, exact: true })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.chart-lab')).toBeVisible()
  }
  await page.getByRole('button', { name: 'Globe', exact: true }).click()
  await expect(page.locator('.planet')).toBeVisible()
})
test('archive stories advance, restart and link to the archive repos', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/')
  await page.waitForFunction(() => document.querySelector('header')?.style.getPropertyValue('--progress'))
  await page.getByText('Project archive').click()
  await page.locator('#archive button').first().click()
  const dialog = page.getByRole('dialog')
  for (const [name, , slug] of archive) {
    await expect(dialog.locator('h2')).toHaveText(name)
    await expect(dialog.locator('.mini-art canvas')).toBeVisible()
    await expect(dialog.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', new RegExp(slug + '$'))
    const action = dialog.locator('.pill.solid')
    await action.click()
    await action.click()
    await expect(action).toHaveText('Replay')
    await action.click()
    await expect(dialog.getByText('Illustration / 01 of 03')).toBeVisible()
    await dialog.getByText('Next story').click()
  }
})

test('the sequencer can stop while the audio device is still starting', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/playground#synth')
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Start sound' }).click()
    await page.getByRole('button', { name: 'Stop sound' }).click()
  }
  await page.getByRole('link', { name: 'Next experiment' }).click()
  await expect(page.getByLabel('Science topic')).toBeVisible()
  expect(errors).toEqual([])
})
