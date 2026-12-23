// Capture the same single-renderer scenes at the representative points
// of a complete, explicitly approved example job. Run from the repo root.
const { chromium } = require('playwright')
const { origin: url, offline } = require('./offline.cjs')
const replay =
  '#v1/64185/0/111/sign.sign,revenue.net,brd.approve,configure.apply,start.start,gate-1-1.approve,gate-2-1.approve,gate-3-1.approve,publish.publish'
;(async () => {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--mute-audio'] })
  const page = await browser.newPage({ viewport: { width: 1200, height: 720 } })
  page.on('pageerror', (err) => console.error(err.message))
  await offline(page)
  await page.goto(url + '/walkthrough' + replay)
  await page.waitForSelector('canvas[data-backend]')
  await page.addStyleTag({
    content:
      '.atl-head,.atl-progress,.atl-foot,.atl-copy,.atl-summary,.atl-map-controls,.atl-words,.atl-figures{display:none!important}.wf{left:37%!important;right:6%!important}.atl-map{top:11%!important;height:77%!important}',
  })
  for (const [index, position] of [
    0.7, 1.45, 2.72, 3.29, 4.33, 5.34, 9.23, 10.52, 14.7, 15.47, 16.48, 17.48,
  ].entries()) {
    await page.evaluate((v) => scrollTo(0, Math.max(680, innerHeight * 1.36) * v), position)
    await page.waitForSelector('canvas[data-scene="' + (index + 1) + '"]', { timeout: 5000 })
    await page.waitForTimeout(650)
    const result = await page.screenshot({
      type: 'jpeg',
      quality: 87,
      clip: { x: 430, y: 80, width: 720, height: 560 },
      path: 'apps/web/public/walkthrough/stills/' + (index + 1) + '.jpg',
    })
    console.log(index + 1, result.length)
  }
  await browser.close()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
