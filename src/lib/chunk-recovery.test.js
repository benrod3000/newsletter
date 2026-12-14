import { describe, expect, it, vi } from 'vitest'
import { recoverChunkOnce } from './chunk-error'
describe('chunk recovery', () => {
  it('reloads at most once per path per minute', () => {
    const map = new Map()
    const storage = { getItem: key => map.get(key), setItem: (key, value) => map.set(key, value) }
    const reload = vi.fn()
    expect(recoverChunkOnce(storage, reload, 100000, '/dashboard')).toBe(true)
    expect(recoverChunkOnce(storage, reload, 100001, '/dashboard')).toBe(false)
    expect(recoverChunkOnce(storage, reload, 100001, '/login')).toBe(true)
    expect(recoverChunkOnce(storage, reload, 160000, '/dashboard')).toBe(true)
    expect(reload).toHaveBeenCalledTimes(3)
  })
  it('does not reload indefinitely when storage is unavailable', () => {
    const reload = vi.fn()
    expect(recoverChunkOnce({ getItem() { throw new Error('blocked') } }, reload)).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })
})
