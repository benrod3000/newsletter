import { afterEach, expect, it, vi } from 'vitest'
import config from '../../vercel.json'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.resetModules()
})

const site = 'https://newsletter.brod3000.com'
const core = 'https://newsletter-core.vercel.app'
const preview = 'https://preview.example.invalid'

it.each([
  ['production', '', site, core, false],
  ['production', 'true', site, core, true],
  ['production', 'true', preview, core, false],
  ['production', 'true', site, preview, false],
  ['wordpress-preview', 'true', preview, preview, true],
  ['wordpress-preview', 'true', preview, core, false],
  ['wordpress-preview', 'true', 'http://localhost', 'http://localhost', false],
])('gates %s with flag %s on %s and API %s', async (mode, flag, origin, api, expected) => {
  vi.stubEnv('MODE', String(mode))
  vi.stubEnv('VITE_WORDPRESS_LOGIN_ENABLED', String(flag))
  vi.stubEnv('VITE_WORDPRESS_PREVIEW', String(flag))
  vi.stubEnv('VITE_API_URL', String(api))
  vi.stubGlobal('window', { location: new URL(String(origin)) })
  expect((await import('./wordpressLogin')).wordpressLoginEnabled).toBe(expected)
})

it('routes four exact endpoints ahead of the SPA and leaves callback CSP to the backend', () => {
  const root = '/api/auth/oauth/wordpress'
  const rules = config.rewrites
  const fallback = new RegExp('^' + rules.at(-1).source + '$')
  const spaHeaders = new RegExp('^' + config.headers[0].source + '$')
  expect(rules.at(-1).destination).toBe('/index.html')
  expect(rules.slice(0, -1)).toEqual(['', '/callback', '/confirm', '/exchange'].map(suffix => ({
    source: root + suffix,
    has: [{ type: 'host', value: new URL(site).hostname }],
    destination: core + root + suffix,
  })))
  for (const suffix of ['', '/callback', '/confirm', '/exchange', '/unknown']) {
    expect(fallback.test(root + suffix)).toBe(false)
    expect(spaHeaders.test(root + suffix)).toBe(false)
  }
  for (const page of ['/login', '/signup', '/oauth/wordpress/continue', '/dashboard']) {
    expect(fallback.test(page)).toBe(true)
    expect(spaHeaders.test(page)).toBe(true)
  }
})
