// Run against a production build from disk. Sample at the same station
// every cycle, measuring both raw JS heap and retained heap after GC.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { origin: url, offline } = require('./offline.cjs')
const replay =
  '#v1/64185/0/111/sign.sign,revenue.net,brd.approve,configure.apply,start.start,gate-1-1.approve,gate-2-1.approve,gate-3-1.approve,publish.publish'
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--mute-audio', '--enable-precise-memory-info', '--js-flags=--expose-gc'],
  })
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  p.on('crash', () => errors.push('crash'))
  await offline(p)
  await p.goto(url + '/walkthrough?stats=1' + replay)
  await p.waitForSelector('canvas[data-backend]', { timeout: 10000 })
  const start = Date.now()
  console.log(b.version(), await p.locator('canvas').getAttribute('data-backend'))
  for (let cycle = 0; cycle < 20; cycle++) {
    const metrics = await p.evaluate(async () => {
      const start = performance.now(),
        chapters = new Set()
      let frames = 0
      await new Promise((resolve, reject) => {
        function tick() {
          const canvas = document.querySelector('canvas')
          if (!canvas) return reject(Error('Unexpected fallback'))
          const t = (performance.now() - start) / 30000
          chapters.add(Number(canvas.dataset.scene))
          frames++
          scrollTo(
            0,
            (document.documentElement.scrollHeight - innerHeight) * (1 - Math.abs(Math.min(1, t) * 2 - 1)),
          )
          if (t >= 1) resolve()
          else requestAnimationFrame(tick)
        }
        tick()
      })
      await new Promise((r) => setTimeout(r, 145))
      const raw = performance.memory.usedJSHeapSize
      window.gc()
      const { geometry, textures, scene } = document.querySelector('canvas').dataset
      return {
        frames,
        chapters: chapters.size,
        raw,
        heap: performance.memory.usedJSHeapSize,
        geometry,
        textures,
        scene,
      }
    })
    console.log(
      JSON.stringify({
        cycle: cycle + 1,
        seconds: Math.round((Date.now() - start) / 1000),
        ...metrics,
        errors,
      }),
    )
    assert.equal(metrics.chapters, 12)
    assert.equal(metrics.scene, '1')
    assert.deepEqual(errors, [])
  }
  await b.close()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
