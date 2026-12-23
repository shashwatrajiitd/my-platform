// Short silent excerpt for the pull request. The longer recording uses Play all.
const { chromium } = require('playwright')
const { origin, offline } = require('./offline.cjs')
const fs = require('node:fs')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: 'out/atlas/raw', size: { width: 896, height: 560 } },
  })
  const video = page.video()
  await offline(page)
  const hash =
    '#v1/64185/3280/---/sign.sign,revenue.net,brd.approve,configure.validator,start.start,gate-1-1.approve'
  await page.goto(origin + '/walkthrough' + hash)
  await page.waitForSelector('canvas[data-backend]')
  await page.evaluate(async () => {
    const frames = [
      [3.28, 3.7, 1600],
      [3.7, 4.04, 550],
      [4.04, 4.78, 2800],
      [4.78, 8, 2800],
      [8, 9.1, 1800],
      [9.1, 9.24, 1650],
      [9.24, 9.65, 2200],
      [9.65, 10.58, 1200],
    ]
    for (const [from, to, duration] of frames) {
      const start = performance.now()
      await new Promise((resolve) => {
        function scrub(now) {
          const t = Math.min(1, (now - start) / duration)
          scrollTo(0, (from + (to - from) * t) * Math.max(680, innerHeight * 1.36))
          if (t < 1) requestAnimationFrame(scrub)
          else resolve()
        }
        requestAnimationFrame(scrub)
      })
    }
  })
  await page.getByRole('button', { name: 'Before fix' }).click()
  await page.waitForTimeout(1050)
  await page.getByRole('button', { name: 'Latest' }).click()
  await page.getByRole('button', { name: 'Hold to approve' }).click({ delay: 960 })
  await page.waitForTimeout(280)
  await page.context().close()
  const path = 'docs/walkthrough/preview.webm'
  await video.saveAs(path)
  console.log('recording', fs.statSync(path).size)
  await browser.close()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
