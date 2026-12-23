// Use Next's prerendered output directly. This fixture has no HTTP listener,
// network fallback, account access or audio output. Run npm run build first.
const fs = require('node:fs')
const path = require('node:path')
const origin = 'https://atlas.invalid'
const project = path.resolve(__dirname, '../..')
async function offline(page, root = path.join(project, 'apps/web/.next')) {
  await page.addInitScript(() => {
    // Refuse hardware audio output even if a test presses the sound button.
    for (const api of ['AudioContext', 'webkitAudioContext']) {
      Object.defineProperty(window, api, {
        configurable: true,
        value: class extends OfflineAudioContext {
          constructor() {
            super(2, 44100, 44100)
          }
          async resume() {}
          async close() {}
        },
      })
    }
    HTMLMediaElement.prototype.play = async function () {
      this.muted = true
    }
  })
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin || !/^\/[A-Za-z0-9._/-]*$/.test(url.pathname)) return route.abort()
    const name = url.pathname
    if (name === '/icon.svg')
      return route.fulfill({
        path: path.join(root, 'server/app/icon.svg.body'),
        contentType: 'image/svg+xml',
      })
    let file
    if (name === '/' || name === '/walkthrough')
      file = path.join(root, 'server/app', name === '/' ? 'index.html' : 'walkthrough.html')
    else if (name.startsWith('/_next/static/')) file = path.join(root, name.slice(7))
    else file = path.join(project, 'apps/web/public', name)
    if (fs.existsSync(file) && fs.statSync(file).isFile()) return route.fulfill({ path: file })
    console.warn('Asset unavailable', name)
    return route.fulfill({ status: 404, body: '' })
  })
}
module.exports = { origin, offline }
