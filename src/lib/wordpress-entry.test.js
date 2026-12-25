import { afterEach, expect, it, vi } from 'vitest'
import { destination, isWordPressEntry, pendingSetup, rememberSetup } from './wordpress-entry'

afterEach(() => { vi.useRealTimers(); rememberSetup(false) })
it('uses only fixed internal destinations', () => {
  expect(destination(isWordPressEntry('?redirect=https://example.invalid'))).toBe('/dashboard')
  expect(destination(isWordPressEntry('?setup=wordpress&redirect=/other'))).toBe('/dashboard/widgets')
})
it('retains the plugin context for OAuth retries and second factor only', () => {
  vi.useFakeTimers()
  rememberSetup(true)
  expect(isWordPressEntry('')).toBe(false)
  expect(isWordPressEntry('', '#requires_totp=true')).toBe(true)
  expect(isWordPressEntry('?oauth_error=cancelled')).toBe(true)
  vi.advanceTimersByTime(600001)
  expect(pendingSetup()).toBe(false)
  rememberSetup(true)
  rememberSetup(false)
  expect(pendingSetup()).toBe(false)
})
