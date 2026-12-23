import { expect, test, type Page } from '@playwright/test'
import { offline, origin } from '../../../tools/walkthrough/offline.cjs'
import { encode, seed } from '../src/walkthrough/replay'
import { demo } from '../src/walkthrough/simulation'

// Run the real animated route in both projects. The rest of this suite
// defaults to reduced motion, which would exercise only the illustrated reader.
test.use({
  reducedMotion: 'no-preference',
  channel: async ({ browserName }, use) => use(browserName === 'chromium' ? 'chromium' : undefined),
})

test.beforeEach(async ({ page }) => {
  // No test in this file should open a system audio device, including on the home page.
  if (process.env.PORTFOLIO_URL === origin) await offline(page)
  else
    await page.addInitScript(() => {
      class SilentContext extends OfflineAudioContext {
        constructor() {
          super(2, 128, 48000)
        }
        async resume() {}
        async close() {}
      }
      Object.assign(window, { AudioContext: SilentContext, webkitAudioContext: SilentContext })
    })
  page.setDefaultTimeout(12_000)
  page.on('pageerror', (error) => {
    throw error
  })
  page.on('console', (message) => {
    if (message.type() === 'error') throw new Error(message.text())
  })
})

function controls(page: Page, touch: boolean) {
  const main = page.locator('main.atlas')
  const button = (name: string) => main.getByRole('button', { name, exact: true })
  const press = (name: string) => (touch ? button(name).tap() : button(name).click())
  async function scene(n: number, layer?: number) {
    await expect(main).toHaveAttribute('data-ch', String(n))
    if (layer !== undefined) await expect(main).toHaveAttribute('data-layer', String(layer))
    await expect(main.locator('canvas')).toHaveAttribute('data-scene', String(n))
    await expect(main.getByText('Simulated run', { exact: true })).toBeVisible()
  }
  async function skip(n: number) {
    const picker = main.getByLabel('Choose chapter')
    if (await picker.isVisible()) await picker.selectOption(String(n))
    else await main.getByRole('button', { name: new RegExp('^Chapter ' + n + ' ') }).click()
    await scene(n)
  }
  return { main, button, press, scene, skip }
}

function replay(at: number, through = 9) {
  return '/walkthrough' + encode(demo(seed, [], through).decisions, [null, null, null], at)
}

async function scrub(page: Page, at: number) {
  await page.evaluate((position) => {
    window.scrollTo({ top: position * Math.max(680, innerHeight * 1.36), behavior: 'instant' })
  }, at)
}

test('the Configurator drops a removed validator and applies the previewed model', async ({
  page,
  hasTouch,
}) => {
  const { main, press, scene } = controls(page, hasTouch)
  await page.goto(replay(3.3, 3))
  await scene(4)
  const detail = main.locator('.wf-detail')
  await press('Fit validator')
  await press('Flow')
  await press('Date validator · Ready')
  await expect(detail.getByRole('heading')).toHaveText('credit-validator')
  await press('Swap model')
  await expect(detail.getByRole('heading')).toHaveText('revenue-builder')
  await expect(detail).toContainText('Parallel matching')
  await expect(main.locator('[data-worker="Date validator"]')).toHaveCount(0)
  await press('JSON')
  const json = main.locator('.wf pre')
  const preview = JSON.parse(await json.innerText())
  expect(preview.project).toBe('Atlas')
  expect(preview.agents).toContainEqual(
    expect.objectContaining({ agent: 'revenue-builder', status: 'Ready' }),
  )
  await expect(json).not.toContainText('"configured"')
  await press('Flow')
  await press('Apply')
  await scene(5)
  await scrub(page, 3.7)
  await scene(4)
  await press('JSON')
  await expect(json).toContainText('"configured"')
  await expect(json).toContainText('parallel matching model')
})

test('workflow zoom, agent inspection and rerouting agree with the actual validator', async ({
  page,
  hasTouch,
}) => {
  const { main, press, scene } = controls(page, hasTouch)
  await page.goto(replay(4.33, 5))
  await scene(5)
  const validator = main.locator('[data-worker="Validator"]')
  const width = () => validator.evaluate((node) => node.getBoundingClientRect().width)
  const initial = await width()
  await press('Zoom workflow in')
  await expect.poll(width).toBeGreaterThan(initial)
  await press('Fit workflow')
  await expect.poll(width).toBeCloseTo(initial, 0)
  await main.locator('[data-worker="Reader"]').press('Enter')
  await expect(main.locator('.wf-detail')).toContainText('order-reader')
  await press('Close agent details')
  if (hasTouch) {
    await validator.tap()
    await press('Reroute')
  } else {
    const box = (await validator.boundingBox())!
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 25, y + 80, { steps: 6 })
    await page.mouse.up()
  }
  await expect(main.locator('.wf-detail')).toContainText('reserve-agent')
  await expect(main.locator('.atl-note')).toContainText('Reserve / live log')
  await press('Leave agent')
  await expect(validator).toHaveAccessibleName('Validator · Away')
  await scrub(page, 6.66)
  await scene(7, 1)
  await press('History')
  const history = main.locator('.av-log')
  await expect(history.locator('[data-event="rerouted"]')).toContainText('Validator')
  await expect(history.locator('[data-event="passed"]')).toContainText('Reserve')
  await press('Close')
  await press('Flow')
  await expect(main.locator('[data-worker="Reserve"]')).toHaveAccessibleName('Reserve · Passed')
})

test('silver checks expose only visible evidence on rewind, repair and approval', async ({
  page,
  hasTouch,
}) => {
  const { main, button, press, scene } = controls(page, hasTouch)
  if (hasTouch) await page.setViewportSize({ width: 320, height: 568 })
  // Start from a completed trace so every future event already exists in memory.
  await page.goto(replay(9.23))
  await scene(7, 2)
  const checks = main.getByRole('region', { name: 'Silver validation' })
  const state = checks.getByRole('status')
  const totals = checks.locator('tfoot td')
  const history = checks.locator('.av-log')
  await expect(totals.nth(0)).toHaveText('12,480')
  await expect(totals.nth(1)).toHaveText('12,462')
  await expect(button('Before fix')).toHaveCount(0)
  // A floating control previously covered the mismatched number at 320px.
  expect(
    await totals.nth(1).evaluate((cell) => {
      const box = cell.getBoundingClientRect()
      return cell.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
    }),
  ).toBe(true)
  expect(await main.evaluate((el) => el.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  await press('History')
  await expect(history.locator('[data-event="failed"]')).toContainText('Late batch missing')
  await expect(
    history.locator('[data-event="repaired"], [data-event="passed"], [data-event="approved"]'),
  ).toHaveCount(0)
  await press('JSON')
  const json = main.locator('.wf pre')
  await expect(json).toContainText('"failed"')
  await expect(json).not.toContainText(/"(repaired|passed|approved)"/)
  await press(hasTouch ? 'Checks' : 'Flow')
  await scrub(page, 9.66)
  await expect(state).toContainText('Passed')
  await expect(totals.nth(1)).toHaveText('12,480')
  await press('Before fix')
  await expect(state).toContainText('Original issue')
  await expect(totals.nth(1)).toHaveText('12,462')
  await press('Latest')
  await expect(checks).toContainText('18 late orders restored')
  await press('History')
  await expect(history.locator('[data-event="repaired"]')).toContainText('Builder')
  await expect(history.locator('[data-event="passed"]')).toContainText('Validator')
  await expect(history.locator('[data-event="approved"]')).toHaveCount(0)
  await scrub(page, 9.02)
  await expect(history.locator('[data-event="failed"]')).toHaveCount(0)
  await press('Close')
  await expect(state).toContainText('Checking')
  await expect(checks.getByRole('table')).toHaveCount(0)
  await expect(button('Before fix')).toHaveCount(0)
  await scrub(page, 10.4)
  await scene(8, 2)
  await expect(state).toContainText('Awaiting approval')
  await scrub(page, 10.68)
  await expect(state).toContainText('Approved')
})

test('Atlas from the home invitation through manual gates, delivery, learning and replay', async ({
  page,
  hasTouch,
}) => {
  test.setTimeout(120_000)
  const { main, button, press, scene, skip } = controls(page, hasTouch)
  await test.step('Sign, ask Atlas, approve the BRD and fit a validator', async () => {
    await page.goto('/')
    const sign = page.getByRole('link', { name: 'Sign the SOW' })
    if (hasTouch) await sign.tap()
    else await sign.press('Enter')
    await expect(page).toHaveURL(/\/walkthrough\?signed=1$/)
    await scene(1)
    await expect(button('Sound')).toHaveAttribute('aria-pressed', 'false')
    await press('Sound')
    await expect(button('Sound')).toHaveAttribute('aria-pressed', 'true')
    await press('Sound')
    await expect(button('Sound')).toHaveAttribute('aria-pressed', 'false')
    await press('Continue')
    await scene(2)
    await press('Call')
    await expect(main).toContainText('Analyst')
    await press('Continue')
    await scene(3)
    await press('Ask Atlas')
    await expect(main).toContainText('Use net revenue')
    await press('Approve BRD')
    await expect(main).toContainText('PRD')
    await press('Continue')
    await scene(4)
    await press('Fit validator')
    await expect(button('Fit validator')).toHaveAttribute('aria-pressed', 'true')
    await press('Apply')
    await scene(5)
  })

  await test.step('Start and reroute a worker using the keyboard', async () => {
    const start = main.getByRole('textbox', { name: 'Type Start' })
    await start.fill('Start')
    await start.press('Enter')
    await expect(button('Follow the orders')).toBeVisible()
    await main.getByRole('button', { name: /^Builder/ }).press('Enter')
    await button('Reroute').press('Enter')
    await expect(main).toContainText('Reserve / live log')
    await press('Leave agent')
    await press('Follow the orders')
  })

  async function review(layer: number, inject = false) {
    await scene(6, layer)
    await press('Inspect ' + ['Raw', 'Bronze', 'Silver', 'Gold'][layer])
    await press('Validate orders')
    await scene(7, layer)
    await press('Replay check')
    if (inject) {
      await press('Drop bad date')
      await expect(main.locator('.atl-note[role=status]')).toContainText(/Fixed.*Invalid day/)
      await expect(button('Drop bad date')).toHaveCount(0)
    }
    await press('Review handoff')
    await scene(8, layer)
    await expect(main).toContainText('Waiting on a human')
    await expect(main).toContainText('12,480 orders match the source')
  }

  const hold = button('Hold to approve')
  await test.step('A tap, an interrupted hold and a rejected attempt cannot release bronze', async () => {
    await review(1, true)
    await press('Hold to approve')
    await hold.focus()
    await page.keyboard.down('Space')
    await button('Reject').focus()
    await page.keyboard.up('Space')
    // Let the interrupted approval deadline pass before testing the same gate.
    await page.waitForTimeout(900)
    await scene(8, 1)
    await press('Reject')
    await press('Reject · Recount orders')
    await scene(6, 1)
    await skip(9)
    await expect(button('Publish to Atlas')).toHaveCount(0)
    await press('Return to decision')
    await scene(8, 1)
    await expect(main).toContainText(/handoff 2/i)
    await hold.press('Space', { delay: 1050 })
  })

  await test.step('Approve two more independent handoffs and publish', async () => {
    await review(2)
    await hold.click({ delay: 1050 })
    await review(3)
    await hold.press('Enter', { delay: 1050 })
    await scene(9)
    await press('Publish to Atlas')
    await expect(main).toContainText('Atlas accepted')
  })

  await test.step('Follow the amount back to the original scope and the rejected work', async () => {
    await press('Trace $2,347,200')
    const trace = page.getByRole('dialog', { name: 'Trace to the signed clause' })
    const trail = trace.getByRole('list')
    for (const layer of ['Gold', 'Silver', 'Bronze'])
      await expect(trail).toContainText(layer + ' handoff approved')
    await expect(trail).toContainText('12,462')
    await expect(trail).toContainText('Use net revenue')
    await expect(trail).toContainText('BRD §2')
    await expect(trail).toContainText('SOW §3')
    await trace.getByText(/All \d+ linked events/).click()
    await expect(trace.locator('details')).toContainText('Bronze rejected')
    await expect(trace.locator('details')).toContainText('Invalid day')
    await press('Close trace')
    await press('Dream')
  })

  await test.step('Vote one change at a time and observe the silver outcome', async () => {
    await scene(10)
    await press(hasTouch ? 'Approve' : 'Reject')
    await expect(main).toContainText('Change the handoff')
    await press('Reject')
    await expect(main).toContainText('Keep the definition')
    await press('Approve')
    await press('Run it again')
    await scene(11)
    await expect(main).toContainText(hasTouch ? 'caught the gap' : '18 orders were missing again', {
      timeout: 12_000,
    })
    await expect(main.getByLabel('Run comparison')).toContainText(/Accepted.*Accepted/s, { timeout: 10_000 })
    await press('Open the map')
    await scene(12)
  })

  await test.step('Explore the map and reopen its actual decisions in a fresh document', async () => {
    const map = main.getByRole('group', { name: /Atlas project map/ })
    // Wait for the camera pullback to settle before measuring the map.
    await page.waitForFunction(() => {
      const plane = document.querySelector('.atl-plane')
      if (!plane) return false
      const transform = new DOMMatrix(getComputedStyle(plane).transform)
      return transform.m22 === 1
    })
    const card = map.getByRole('button', { name: /Approvals/ })
    const width = () => card.evaluate((e) => e.getBoundingClientRect().width)
    const left = () => card.evaluate((e) => e.getBoundingClientRect().left)
    const initial = await width()
    const start = await left()
    await map.press('ArrowRight')
    await expect.poll(left).toBeLessThan(start)
    await press('Zoom in')
    await expect.poll(width).toBeGreaterThan(initial)
    await press('Fit map')
    await expect.poll(width).toBeCloseTo(initial, 0)
    await expect.poll(left).toBeCloseTo(start, 0)
    const details = page.getByRole('dialog', { name: 'Map details' })
    await card.click()
    await expect(details).toContainText('Bronze rejected')
    await press('Close details')
    await press('Share this run')
    await expect(page).toHaveURL(/\/walkthrough#v1\//)
    const replay = page.url()
    await page.goto('about:blank')
    await page.goto(replay)
    await scene(12)
    await expect(button('Sound')).toHaveAttribute('aria-pressed', 'false')
    await map.getByRole('button', { name: /Failed tests/ }).click()
    await expect(details).toContainText('Invalid day')
    await expect(details).toContainText('Late batch missing')
    await press('Close details')
    await map.getByRole('button', { name: /Next run/ }).click()
    await expect(details).toContainText(hasTouch ? 'before validation' : 'Late batch missing')
    await press('Close details')
    await press('Start again')
    await scene(1)
    await expect(button('Sign the SOW')).toBeVisible()
  })
})

test('skipping ahead never publishes and a forged approval cannot restore a delivery', async ({
  page,
  hasTouch,
}) => {
  const { button, press, scene, skip } = controls(page, hasTouch)
  await page.goto('/walkthrough')
  await scene(1)
  await skip(9)
  await expect(button('Publish to Atlas')).toHaveCount(0)
  await press('Return to decision')
  await scene(1)
  await press('Share this run')
  await expect(page).toHaveURL(/#v1\//)
  const forged = page.url() + 'gate-3-1.approve,publish.publish'
  await page.goto('about:blank')
  await page.goto(forged)
  await scene(1)
  await expect(button('Sign the SOW')).toBeVisible()
})

test('reduced motion exposes all twelve illustrated chapters without a live canvas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/walkthrough')
  const reader = page.locator('.atl-reader')
  await expect(reader.getByRole('heading', { level: 2 })).toHaveCount(12)
  await expect(page.locator('canvas')).toHaveCount(0)
  const illustrations = reader.locator('figure img')
  await expect(illustrations).toHaveCount(12)
  for (const image of await illustrations.all()) {
    await image.scrollIntoViewIfNeeded()
    await expect.poll(() => image.evaluate((e) => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
  await expect(reader).toContainText('Built with the Turgon team')
})

test('following two share fragments in one document restores both position and decisions', async ({
  page,
  hasTouch,
}) => {
  const { button, press, scene } = controls(page, hasTouch)
  await page.goto('/walkthrough')
  await scene(1)
  const documentHandle = await page.evaluateHandle(() => document)
  await press('Share this run')
  await expect(page).toHaveURL(/#v1\//)
  const unsigned = page.url()
  await press('Sign the SOW')
  await scene(2)
  await press('Share this run')
  await expect(page).not.toHaveURL(unsigned)
  const signed = page.url()
  await page.goto(unsigned)
  await scene(1)
  await expect(button('Sign the SOW')).toBeVisible()
  await page.goto(signed)
  await scene(2)
  await expect(button('Call')).toBeVisible()
  expect(await documentHandle.evaluate((initial) => initial === document)).toBe(true)
})

test('rewinding delivery hides acceptance and tracing until Atlas responds', async ({ page, hasTouch }) => {
  const { main, scene, button, press } = controls(page, hasTouch)
  await page.goto(replay(14.23))
  await scene(9)
  await expect(main).toContainText('Ready for review')
  await expect(main).not.toContainText('Atlas accepted')
  await expect(button('Trace $2,347,200')).toBeDisabled()
  await press('View acceptance')
  await expect(button('Trace $2,347,200')).toBeEnabled()
  await expect(main).toContainText('Atlas accepted')
})

test('the signature loads near the invitation and crossing the paper signs the project', async ({ page }) => {
  await page.goto('/#atlas')
  const paper = page.locator('#atlas svg[role=img]')
  await paper.scrollIntoViewIfNeeded()
  const rect = await paper.boundingBox()
  if (!rect) throw Error('Paper not visible')
  const y = rect.y + 0.49 * rect.height
  await page.mouse.move(rect.x + 0.15 * rect.width, y)
  await page.mouse.down()
  await page.mouse.move(rect.x + 0.86 * rect.width, y, { steps: 10 })
  await page.mouse.up()
  await expect(page).toHaveURL(/walkthrough\?signed=1/)
  await expect(page.locator('main h1')).toHaveText('Project signed.')
})

test('the score turns off on page hide and stays off on return', async ({ page, hasTouch }) => {
  const { press, button, scene } = controls(page, hasTouch)
  await page.goto('/walkthrough')
  await scene(1)
  await press('Sound')
  await expect(button('Sound')).toHaveAttribute('aria-pressed', 'true')
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new Event('pageshow'))
  })
  await expect(button('Sound')).toHaveAttribute('aria-pressed', 'false')
})

test('failure to create a renderer leaves a readable story', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null })
  })
  // With no graphics contexts the GPU library may log its own diagnostics.
  page.removeAllListeners('console')
  await page.goto('/walkthrough?gl')
  await expect(page.locator('.atl-reader section')).toHaveCount(12)
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.locator('.atl-reader')).toContainText('12,462 orders')
})
