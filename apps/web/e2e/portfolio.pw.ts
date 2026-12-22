import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
  // Keep routine CI isolated from quota-bearing model calls.
  await page.route('**/api/assistant', (route) => route.fulfill({ json: { enabled: false } }))
  await page.goto('/')
  await expect(page.locator('h1')).toHaveText('Shashwat Raj.')
  await page.waitForFunction(() => document.querySelector('header')?.style.getPropertyValue('--progress'))
})

test('questions, follow-ups, citations and navigation', async ({ page }) => {
  await page.getByRole('button', { name: 'Ask AI', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('input')).toBeFocused()
  await dialog.getByText('What does he do at Turgon AI?').click()
  await expect(dialog.locator('.turn')).toContainText('Glamdring')
  await dialog.locator('input').fill('Tell me more')
  await dialog.locator('input').press('Enter')
  await expect(dialog.locator('.turn').last()).toContainText('six bugs')
  await dialog.locator('.turn a').last().click()
  await expect(dialog).toBeHidden()
  await expect(page.locator('#experience h2')).toBeInViewport()
  await page
    .getByRole('button', { name: /Purplle/ })
    .first()
    .click()
  await expect(page.locator('#role1')).toHaveAttribute('aria-hidden', 'false')
})

test('Turgon’s test run follows manual steps, scrolling and jumps back', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 740 })
  const story = page.locator('#experience .story')
  const nav = story.locator('.story-nav')
  const labels = ['01 Scenario', '02 Action', '03 Evidence']
  const check = async (index: number) => {
    await expect(nav.getByRole('button', { pressed: true })).toHaveAccessibleName(labels[index])
    await expect(story.locator('.sequence h3')).toContainText(['sentence', 'browser', 'happened'][index])
    if (index === 2) await expect(story.locator('.sequence')).toContainText('six bugs')
  }

  // Reduced motion keeps the story under manual control.
  await expect(story.locator('.test-visual')).toBeVisible()
  for (const index of [1, 2, 0]) {
    await nav.getByRole('button', { name: labels[index] }).click()
    await check(index)
    expect(await story.evaluate((el) => el.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  }

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(() => story.evaluate((el) => el.clientHeight > innerHeight)).toBe(true)
  for (const [index, fraction] of [0, 0.5, 0.9].entries()) {
    await story.evaluate((el, progress) => {
      const start = el.getBoundingClientRect().top + scrollY
      window.scrollTo({ top: start + (el.clientHeight - innerHeight) * progress, behavior: 'instant' })
    }, fraction)
    await check(index)
  }
  await nav.getByRole('button', { name: labels[0] }).click()
  await check(0)
  await expect.poll(() => story.evaluate((el) => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2)
  for (const [index, name] of ['Run example', 'Review evidence', 'Replay example'].entries()) {
    await story.getByRole('button', { name }).click()
    await check((index + 1) % 3)
  }
})

test('project walkthroughs, archive and downloads', async ({ page }) => {
  await page.locator('.art').first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Review', { exact: true }).click()
  await expect(dialog).toContainText('timestamp')
  await dialog.getByText('Next project').click()
  await expect(dialog).toContainText('Grounded RAG')
  await dialog.getByText('Next project').click()
  await expect(dialog).toContainText('In progress')
  await dialog.getByLabel('Close').click()
  await page.getByText('Project archive').click()
  await expect(page.locator('#archive a')).toHaveCount(8)
  for (const item of await page.locator('#experience .actions a').all()) {
    const res = await page.request.get((await item.getAttribute('href'))!)
    expect((await res.body()).subarray(0, 5).toString()).toBe('%PDF-')
  }
})

test('graph, classifier, shell and command menu', async ({ page }, info) => {
  await page.locator('.graph').getByText('Manim').click()
  await expect(page.locator('.lab-copy h3')).toHaveText('Manim')
  await page.locator('.lab-copy .text-link').click()
  await expect(page.locator('dialog h2')).toHaveText('Science Communicator')
  await page.getByLabel('Close').click()
  await page.getByText('Neural net', { exact: true }).click()
  await page.getByText('XOR', { exact: true }).click()
  await page.locator('.training').click({ position: { x: 10, y: 15 } })
  await expect(page.locator('.training circle')).toHaveCount(81)
  await page.getByText('Train model').click()
  await expect(page.locator('.lab-copy')).toContainText(/Epoch [1-9]/)
  await page.getByText('Pause', { exact: true }).click()
  await page.getByLabel('Reset model').click()
  await expect(page.locator('.lab-copy')).toContainText('Epoch 0')
  if (info.project.name === 'desktop') await page.keyboard.press('Meta+k')
  else await page.getByLabel('Open menu').click()
  await page.getByLabel('Search portfolio').fill('terminal')
  await page.getByLabel('Search portfolio').press('Enter')
  await page.getByLabel('Terminal command').fill('projects')
  await page.getByLabel('Terminal command').press('Enter')
  await expect(page.locator('.output')).toContainText('Migration Toolkit')
  await page.getByLabel('Terminal command').press('ArrowUp')
  await expect(page.getByLabel('Terminal command')).toHaveValue('projects')
})

test('alternate art, sound, graphics controls and motion preference', async ({ page }, info) => {
  const sound = page.getByRole('button', { name: 'Sound', exact: true })
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await sound.click()
  await page.getByLabel('Next sculpture').click()
  await expect(page.locator('.hero .caption')).toContainText('Phase Loop')
  await page.getByLabel('Open sculpture studio').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Previous sculpture').click()
  await expect(dialog).toContainText('Neural Knot')
  if (info.project.name === 'desktop') {
    await expect(dialog.locator('canvas.live')).toBeVisible()
    await expect(dialog.getByText('speed')).toBeHidden()
    const range = dialog.getByLabel('zoom')
    await range.press('ArrowRight')
    await expect(range).toHaveValue('1.05')
    await dialog.getByLabel('Reset sculpture').click()
    await expect(range).toHaveValue('1')
  }
  await dialog.getByLabel('Close').click()
  await expect(dialog).toBeHidden()
})

test('fallback and responsive layouts', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: any[]) {
      return args[0] === 'webgl2' ? null : Reflect.apply(original, this, args)
    } as typeof original
  })
  await page.reload()
  await page.getByLabel('Next sculpture').click()
  await expect(page.locator('.poster')).toHaveCSS('opacity', '1')
  await expect(page.locator('.poster')).toHaveCSS('background-image', /1.webp/)
  await page.getByLabel('Open sculpture studio').click()
  await expect(page.getByText(/Static view/)).toBeVisible()
  await page.getByLabel('Close').click()
  for (const width of [320, 375, 430, 768, 820, 1024, 1366, 1920]) {
    await page.setViewportSize({ width, height: width < 500 ? 740 : 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(
      1,
    )
  }
})

test('old profile links land in the right chapter', async ({ page }) => {
  for (const [profile, target] of Object.entries({
    developer: 'lab',
    recruiter: 'experience',
    stalker: 'about',
    adventurer: 'work',
  })) {
    await page.goto('/profile/' + profile)
    await expect(page).toHaveURL('/#' + target)
    await expect(page.locator('#' + target + ' h2').first()).toBeInViewport()
  }
})

test('live GPU, audio playback, drag and artwork export', async ({ page }, info) => {
  test.setTimeout(60000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (this instanceof AnalyserNode) Object.assign(window, { meter: this })
      return Reflect.apply(connect, this, args)
    } as typeof connect
  })
  await page.reload()
  const hero = page.locator('.hero canvas.live')
  await expect(hero).toBeVisible()
  await page.locator('.sound').click()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const input = Reflect.get(window, 'meter') as AnalyserNode
        const samples = new Float32Array(256)
        input.getFloatTimeDomainData(samples)
        return Math.max(...samples)
      }),
    )
    .toBeGreaterThan(0.001)
  await page.locator('.sound').click()
  await page.getByLabel('Open sculpture studio').click()
  const studio = page.locator('.studio canvas.live')
  await expect(studio).toBeVisible()
  await page.locator('.studio').getByLabel('speed').press('Home')
  await page.getByLabel('Glacier').click()
  await expect(page.getByLabel('Glacier')).toHaveAttribute('aria-pressed', 'true')
  const box = (await studio.boundingBox())!
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await studio.evaluate((canvas) => {
    canvas.addEventListener('pointerdown', () => canvas.setAttribute('data-dragged', 'true'), { once: true })
  })
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 175, y + 55, { steps: 8 })
  await page.mouse.up()
  await expect(studio).toHaveAttribute('data-dragged', 'true')
  await studio.press('ArrowLeft')
  if (info.project.name === 'touch') {
    await expect(page.locator('.studio').getByLabel('speed')).toHaveValue('0')
    await page.locator('dialog .close').tap()
    await expect(page.locator('dialog')).toBeHidden()
    return
  }
  const downloading = page.waitForEvent('download')
  await page.getByLabel('Save artwork').click()
  const download = await downloading
  expect(download.suggestedFilename()).toMatch(/\.png$/)
  const stream = await download.createReadStream()
  let bytes = 0
  for await (const chunk of stream) bytes += chunk.length
  expect(bytes).toBeGreaterThan(50000)
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toBeHidden()
})

test('Gemini mode, attribution, network failure and private mode', async ({ page }) => {
  let count = 0
  await page.route('**/api/assistant', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { enabled: true } })
    count++
    if (count === 1) return route.fulfill({ json: { answer: 'A supported answer.', source: 'Education' } })
    return route.fulfill({ status: 503 })
  })
  await page.getByRole('button', { name: 'Ask AI', exact: true }).click()
  const dialog = page.locator('dialog')
  await expect(dialog.getByText('Use on-device AI')).toBeVisible()
  for (const query of ['education', 'Purplle', 'Samsung']) {
    if (query === 'Samsung') await dialog.getByText('Use on-device AI').click()
    await dialog.locator('input').fill(query)
    await dialog.locator('input').press('Enter')
    await expect(dialog.locator('.turn').last()).not.toContainText('Searching…')
  }
  await expect(dialog.locator('.turn').first()).toContainText('Gemini · Education')
  await expect(dialog.locator('.turn').nth(1)).toContainText('On device · Purplle')
  await expect(dialog.locator('.turn').last()).toContainText('On device · Samsung')
  expect(count).toBe(2)
})

test('storyboard demo shows the submitted topic and cycles through scenes', async ({ page }) => {
  let submitted = ''
  await page.route('**/api/assistant', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { enabled: true } })
    submitted = route.request().postDataJSON().message
    return route.fulfill({
      json: { scenes: ['A', 'B', 'C'].map((title) => ({ title, visual: 'sketch', narration: 'script' })) },
    })
  })
  await page.locator('.art').first().click()
  const dialog = page.locator('dialog')
  await dialog.locator('summary').click()
  await dialog.getByLabel('Science topic').fill('Waves')
  await dialog.getByLabel('Generate storyboard').click()
  await dialog.getByText('Scene 3').click()
  expect(submitted).toBe('Waves')
  await expect(dialog.locator('strong')).toHaveText('C')
})
