import { describe, expect, it } from 'vitest'
import config from '../../vercel.json'

const fallback = config.rewrites.find(r => r.destination === '/index.html')
const matches = path => new RegExp('^' + fallback.source + '$').test(path)

describe('SPA routing', () => {
  it('does not rewrite missing assets to the application shell', () => {
    for (const path of [
      '/assets/Demo-old.js', '/assets/index-old.css', '/assets/nested/chunk.js',
      '/samples/missing.csv', '/audience-discovery.js', '/audience-discovery-core.js',
      '/audience-discovery.css', '/audience-discovery.html', '/favicon.svg', '/robots.txt', '/sitemap.xml',
    ]) expect(matches(path), path).toBe(false)
  })

  it('keeps direct loads, deep links and the application 404 working', () => {
    for (const path of [
      '/', '/demo', '/docs', '/docs/changelog', '/dashboard/subscribers', '/login',
      '/oauth/callback', '/w/form-id', '/newsletter/artist-name', '/newsletter/artist.name',
      '/assets-example', '/unknown-page',
    ]) expect(matches(path), path).toBe(true)
  })
})
