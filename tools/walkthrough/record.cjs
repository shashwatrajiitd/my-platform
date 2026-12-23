// Play the unmodified public controls from start to end. The optional blind
// pass removes words at capture time, including the drawn page typography.
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const hidden = process.argv.includes('--blind')
const { origin: url, offline } = require('./offline.cjs')
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
  const size = { width: 1200, height: 750 }
  const ctx = await b.newContext({
    viewport: size,
    recordVideo: { dir: 'out/atlas/raw', size: { width: 960, height: 600 } },
  })
  const page = await ctx.newPage()
  const video = page.video()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  if (hidden)
    await page.addInitScript(() => {
      const suppress = (str, x, y) => {}
      CanvasRenderingContext2D.prototype.fillText = suppress
      const start = () => {
        if (!document.documentElement) {
          requestAnimationFrame(start)
          return
        }
        const css = document.createElement('style')
        css.textContent =
          '*{ -webkit-text-fill-color:transparent!important;text-shadow:none!important}input::placeholder{color:transparent!important}.atl-copy,.atl-head,.atl-foot,.atl-summary,.atl-total,.atl-figures,.atl-result,.atl-map-controls{opacity:0!important}.atl-plane button svg{height:25px;width:25px}.atl-badge{visibility:hidden}'
        document.documentElement.append(css)
      }
      start()
    })
  await offline(page)
  if (!hidden) {
    await page.goto(url + '/#atlas')
    await page.locator('#atlas').evaluate((e) => e.scrollIntoView({ behavior: 'instant', block: 'center' }))
    await page.waitForTimeout(1600)
    await page.getByRole('link', { name: 'Sign the SOW' }).click()
  } else await page.goto(url + '/walkthrough')
  await page.waitForSelector('canvas[data-backend]', { timeout: 12000 })
  await page.waitForTimeout(500)
  if (!hidden) await page.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' }))
  await page.waitForTimeout(850)
  await page.getByRole('button', { name: 'Play all' }).click()
  const start = Date.now()
  const chapters = []
  while (Date.now() - start < 135000) {
    const state = await page.evaluate(() => [
      Number(document.querySelector('main').dataset.ch),
      document.querySelector('canvas')?.dataset.backend,
      document.querySelector('.atl-play')?.textContent,
      document.querySelector('.atl-copy')?.innerText.slice(-100),
    ])
    if (state[0] !== chapters.at(-1)) {
      console.log(Math.round((Date.now() - start) / 1000), ...state)
      chapters.push(state[0])
    }
    if (state[2] === 'Play all' || !state[1]) break
    await page.waitForTimeout(145)
  }
  await page.waitForTimeout(1300)
  await ctx.close()
  const path = 'out/atlas/' + (hidden ? 'silent-study' : 'play-all') + '.webm'
  await video.saveAs(path)
  console.log('recording', path, fs.statSync(path).size, 'bytes', errors)
  await b.close()
  assert.deepEqual(chapters, [1, 2, 3, 4, 5, 6, 7, 8, 6, 7, 8, 6, 7, 8, 9, 10, 11, 12])
  assert.deepEqual(errors, [])
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
