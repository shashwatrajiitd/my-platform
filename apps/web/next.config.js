// Next looks for .env under apps/web. Read just the private server key from
// the workspace root as a fallback. Never add it to nextConfig.env.
const fs = require('node:fs')
const path = require('node:path')
const envPath = path.resolve(__dirname, '../../.env')
if (!process.env.GEMINI_API_KEY && fs.existsSync(envPath)) {
  const key = require('dotenv').parse(fs.readFileSync(envPath)).GEMINI_API_KEY
  if (key) process.env.GEMINI_API_KEY = key
}

/** @type {import('next').NextConfig} */
const isTurbopack = process.env.TURBOPACK === '1'

const compiler = isTurbopack
  ? undefined
  : {
      removeConsole: process.env.NODE_ENV === 'production',
    }

const nextConfig = {
  distDir: process.env.PLAY_BUILD || ".next",
  async redirects() {
    return [{
      source: '/legacy/:profile(developer|adventurer|stalker|recruiter).html',
      destination: '/profile/:profile',
      permanent: false,
    }]
  },
  reactStrictMode: true,
  images: {
    domains: [],
    unoptimized: true, // For static exports if needed
  },
  // Transpile shared packages
  transpilePackages: ['@portfolio/ui', '@portfolio/types', '@portfolio/utils'],
  // Optimize compilation
  swcMinify: true,
  ...(compiler ? { compiler } : {}),
  // Optimize package imports (Next.js 14+)
  experimental: {
    optimizePackageImports: ['@portfolio/ui', '@portfolio/types', '@portfolio/utils'],
  },
}

module.exports = nextConfig
