import { expect, test } from '@playwright/test'
import { catalog } from '../src/play/catalog'

test.beforeEach(async ({ context, page }) => {
  context.on('weberror', (error) => {
    throw error.error()
  })
  // Keep all tests local, including the storyboard's availability probe.
  await page.route('**/api/assistant', (route) => route.fulfill({ json: { enabled: false } }))
})

test('all 20 stages load in sequence, fit the viewport and wrap to the first', async ({ page }) => {
  test.setTimeout(90000)
  const shaderErrors: string[] = []
  page.on('console', (entry) => {
    if (entry.type() === 'error' && /THREE.WebGLProgram|Shader Error/.test(entry.text())) {
      shaderErrors.push(entry.text())
    }
  })
  await page.goto('/playground')
  await expect(page.locator('.pg-card')).toHaveCount(20)
  await page.locator('.pg-card').first().click()
  for (const { slug, name } of catalog) {
    await test.step(name, async () => {
      await expect(page).toHaveURL('/playground#' + slug)
      await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
      await expect(page.locator('.pg-stage')).toBeVisible()
      await expect(page.locator('.pg-controls :is(button,input,select)').first()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
      await page.getByRole('link', { name: 'Next experiment' }).click()
    })
  }
  await expect(page.getByLabel('Explode')).toBeVisible()
  expect(shaderErrors).toEqual([])
})

test('lens controls, focus mode, previous experiment and gallery navigation', async ({ page }) => {
  await page.goto('/playground#lens')
  const lens = page.locator('.pg-stage canvas')
  await expect(lens).toBeVisible()
  await expect.poll(() => lens.evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(300)
  await page.getByLabel('Finish').selectOption({ label: 'Bronze' })
  await expect(page.getByLabel('Finish').locator('option:checked')).toHaveText('Bronze')
  const split = page.getByLabel('Explode')
  await split.press('End')
  await expect(split).toHaveValue('100')
  await page.getByRole('button', { name: 'Focus mode' }).click()
  await expect(page.getByRole('link', { name: 'All experiments' })).toBeHidden()
  await page.getByRole('button', { name: 'Exit focus mode' }).click()
  await expect(split).toHaveValue('100')
  await page.getByRole('link', { name: 'Previous experiment' }).click()
  await expect(page.getByRole('link', { name: 'Save SVG' })).toHaveAttribute('download', 'curve.svg')
  await page.getByRole('link', { name: 'All experiments' }).click()
  await expect(page.locator('.pg-card')).toHaveCount(20)
})

test('storyboard generation keeps human edits for the approved preview', async ({ page }) => {
  const scenes = ['Refraction', 'Dispersion', 'Spectrum'].map((title) => ({
    title,
    visual: 'A beam enters a prism.',
    narration: 'A beam of white light bends.',
  }))
  let submitted
  await page.route('**/api/assistant', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { enabled: true } })
    submitted = route.request().postDataJSON()
    return route.fulfill({ json: { scenes } })
  })
  await page.goto('/playground#director')
  await page.getByLabel('Science topic').fill('How a prism works')
  await page.getByRole('button', { name: 'Generate' }).click()
  await expect(page.getByRole('heading', { name: 'Refraction' })).toBeVisible()
  expect(submitted).toEqual({ mode: 'plan', message: 'How a prism works' })
  const narration = 'Light changes direction as it enters the glass.'
  await page.getByLabel('Narration').fill(narration)
  await page.getByRole('button', { name: '2', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Dispersion' })).toBeVisible()
  await page.getByRole('button', { name: 'Approve & preview' }).click()
  await expect(page.locator('.pg-stage')).toContainText(narration)
  await page.getByRole('button', { name: 'Edit' }).click()
  await expect(page.getByLabel('Narration')).toHaveValue(narration)
})

test('the shared board sends a stroke and its undo to another open tab', async ({ page }) => {
  await page.goto('/playground#board')
  const opened = page.context().waitForEvent('page')
  await page.getByRole('link', { name: /New tab/ }).click()
  const other = await opened
  const peer = other.locator('.pg-stage canvas')
  await expect(peer).toBeVisible()
  await page.bringToFront()
  const board = page.locator('.pg-stage canvas')
  await board.scrollIntoViewIfNeeded()
  const bounds = (await board.boundingBox())!
  // Read the midpoint of a new line away from the cursor and the origin marker.
  const pixel = () =>
    peer.evaluate((canvas: HTMLCanvasElement) => {
      const x = Math.round((canvas.width * 65) / canvas.clientWidth)
      const y = Math.round((canvas.height * 40) / canvas.clientHeight)
      return canvas.getContext('2d')!.getImageData(x, y, 1, 1).data[3]
    })
  await expect.poll(pixel).toBe(0)
  await page.mouse.move(bounds.x + 40, bounds.y + 40)
  await page.mouse.down()
  await page.mouse.move(bounds.x + 90, bounds.y + 40)
  await page.mouse.up()
  await expect.poll(pixel).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect.poll(pixel).toBe(0)
  await other.close()
})

test('local edits queue while disconnected, sync on reconnect and persist across reloads', async ({ page }) => {
  await page.goto('/playground#state')
  await page.getByRole('button', { name: 'Disconnect' }).click()
  const title = 'Draft written offline'
  await page.getByLabel('Local document').fill(title)
  await expect(page.getByRole('status')).toContainText('queued')
  await expect(page.locator('.replicas p')).not.toHaveText(title)
  await page.getByRole('button', { name: 'Reconnect' }).click()
  await expect(page.locator('.replicas p')).toHaveText(title)
  await expect(page.getByRole('status')).toContainText('In sync')
  await page.reload()
  await expect(page.getByLabel('Local document')).toHaveValue(title)
  await expect(page.locator('.replicas p')).toHaveText(title)
})

test('each featured project has three interactive chapters and a replay', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/')
  await page.waitForFunction(() => document.querySelector('header')?.style.getPropertyValue('--progress'))
  await page.getByRole('button', { name: 'Open Science Communicator' }).click()
  const dialog = page.getByRole('dialog')
  const stories = [
    ['Science Communicator', 'Plan three shots', 'Inspect frame 42', 'Pull the camera back', 'All eight rings'],
    ['Grounded RAG', 'Find passages', 'Isolate the source', 'Run 80 ÷ 1000', '0.08 seconds'],
    ['Migration Toolkit', 'Profile the rows', 'Map by ID', 'Run a dry check', '0 written'],
  ]
  for (const [title, first, second, third, result] of stories) {
    await expect(dialog.locator('h2')).toHaveText(title)
    for (const [chapter, action] of [first, second, third].entries()) {
      if (chapter) await dialog.getByRole('button', { name: 'Next chapter' }).click()
      await expect(dialog.locator('.reel-track [aria-current]')).toHaveAccessibleName(
        new RegExp('Chapter ' + (chapter + 1)),
      )
      await dialog.getByRole('button', { name: action }).click()
    }
    await expect(dialog.locator('.reel-sub')).toContainText(result)
    await dialog.getByRole('button', { name: 'Replay story' }).click()
    await expect(dialog.getByRole('button', { name: first })).toBeVisible()
    await dialog.getByRole('button', { name: 'Next project' }).click()
  }
  await expect(dialog.locator('h2')).toHaveText('Science Communicator')
})
