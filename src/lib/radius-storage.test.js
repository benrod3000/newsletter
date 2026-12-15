import { afterEach, describe, expect, it } from 'vitest'
import { normalizeRadiusFilter, radiusStorageKey, readRadiusFilter, writeRadiusFilter } from './radius-storage'

afterEach(() => sessionStorage.clear())
const location = { lat: 0, lng: 0, radius: 25, city: 'Example' }
const filter = { locations: [location] }

describe('applied radius persistence', () => {
  it('scopes persisted state by account and workspace', () => {
    const key = radiusStorageKey('a', 'one@example.test')
    writeRadiusFilter(key, filter)
    expect(readRadiusFilter(key)?.locations[0]).toMatchObject(location)
    expect(readRadiusFilter(radiusStorageKey('b', 'one@example.test'))).toBeNull()
    expect(readRadiusFilter(radiusStorageKey('a', 'two@example.test'))).toBeNull()
  })
  it('ignores the old unscoped key and clears the active one', () => {
    const key = radiusStorageKey('a', 'one@example.test')
    sessionStorage.setItem('geo-filter-state', JSON.stringify({ ...filter, applied: true }))
    expect(readRadiusFilter(key)).toBeNull()
    writeRadiusFilter(key, filter)
    writeRadiusFilter(key, null)
    expect(readRadiusFilter(key)).toBeNull()
  })
  it('rejects corrupted and out-of-range selections as a whole', () => {
    expect(normalizeRadiusFilter({ locations: [location, { lat: 91, lng: 0, radius: 5 }] })).toBeNull()
    expect(normalizeRadiusFilter({ locations: [{ ...location, radius: 0 }] })).toBeNull()
    expect(normalizeRadiusFilter({ locations: Array(6).fill(location) })).toBeNull()
    const key = radiusStorageKey('a', 'one@example.test')
    sessionStorage.setItem(key, '{invalid')
    expect(readRadiusFilter(key)).toBeNull()
  })
  it('never stores state without a signed-in account and workspace', () => {
    expect(radiusStorageKey(null, 'one@example.test')).toBeNull()
    expect(radiusStorageKey('a', null)).toBeNull()
  })
})
