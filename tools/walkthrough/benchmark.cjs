// Optional baseline is the .next directory from the pristine revision built
// with the same installed dependencies. No HTTP server or audio device needed.
const { chromium, webkit } = require('playwright')
const { origin, offline } = require('./offline.cjs')
const baseline = process.argv[2]
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]
const replay =
  '#v1/64185/0/111/sign.sign,revenue.net,brd.approve,configure.apply,start.start,gate-1-1.approve,gate-2-1.approve,gate-3-1.approve,publish.publish'
async function compare(browser, options) {
  const samples = [[], []]
  for (let i = 0; i < 10; i++) {
    for (const which of i % 2 ? [1, 0] : [0, 1]) {
      const page = await browser.newPage(options)
      await offline(page, which ? undefined : baseline)
      await page.addInitScript(() => {
        if (PerformanceObserver.supportedEntryTypes.includes('largest-contentful-paint'))
          new PerformanceObserver((e) => (window.lcp = e.getEntries().at(-1).startTime)).observe({
            type: 'largest-contentful-paint',
            buffered: true,
          })
      })
      await page.goto(origin + '/')
      await page.waitForTimeout(650)
      if (i > 0)
        samples[which].push(
          await page.evaluate(() => {
            const n = performance.getEntriesByType('navigation')[0]
            const r = performance.getEntriesByType('resource')
            return {
              load: n.loadEventEnd,
              fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
              lcp: window.lcp,
              walk: r.filter((x) => /walkthrough|atlas\//.test(x.name)).length,
            }
          }),
        )
      await page.close()
    }
  }
  for (const [k, sample] of samples.entries())
    console.log(
      k ? 'after' : 'before',
      JSON.stringify(sample),
      Object.fromEntries(Object.keys(sample[0]).map((key) => [key, median(sample.map((s) => s[key]))])),
    )
}
async function fps(browser, options) {
  const page = await browser.newPage(options)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await offline(page)
  await page.goto(origin + '/walkthrough' + replay)
  await page.waitForSelector('canvas[data-backend]')
  const result = await page.evaluate(async () => {
    const canvas = document.querySelector('canvas')
    const chapters = new Set()
    const start = performance.now()
    let frames = 0
    await new Promise((resolve) => {
      function frame(now) {
        const t = Math.min(1, (now - start) / 24000)
        chapters.add(canvas.dataset.scene)
        scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * t)
        frames++
        if (t < 1) requestAnimationFrame(frame)
        else resolve()
      }
      requestAnimationFrame(frame)
    })
    return {
      fps: (frames * 1000) / (performance.now() - start),
      chapters: [...chapters],
      backend: canvas.dataset.backend,
      frames,
    }
  })
  console.log('traverse', result, errors)
  await page.close()
}
;(async () => {
  for (const phone of [false, true]) {
    const browser = phone
      ? await webkit.launch()
      : await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
    console.log(phone ? 'Emulated phone' : 'Desktop', browser.version())
    const options = {
      viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      hasTouch: phone,
      isMobile: phone,
    }
    if (baseline) await compare(browser, options)
    await fps(browser, options)
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
