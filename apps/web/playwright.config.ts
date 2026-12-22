import { defineConfig } from '@playwright/test'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const baseURL = process.env.PORTFOLIO_URL || 'http://localhost:3100'
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.ts',
  workers: 1,
  outputDir: join(tmpdir(), 'sr-e2e'),
  use: { baseURL, reducedMotion: 'reduce' },
  webServer: process.env.PORTFOLIO_URL
    ? undefined
    : { command: 'npm run start -- -p 3100', url: baseURL, reuseExistingServer: true },
  projects: [
    {
      name: 'desktop',
      use: {
        browserName: 'chromium',
        viewport: { width: 1440, height: 900 },
        launchOptions: { args: ['--enable-unsafe-swiftshader'] },
      },
    },
    {
      name: 'touch',
      use: { browserName: 'webkit', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
})
