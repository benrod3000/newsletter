import { describe, expect, it } from 'vitest'
import { isLocationSource, sourceResponseMatches, sourceRangeLabel } from './location-source'

describe('location-source filters', () => {
  it('recognizes only implemented sources', () => {
    for (const source of ['all', 'ip_estimate', 'browser_reported', 'unknown', 'missing']) expect(isLocationSource(source)).toBe(true)
    for (const source of ['precise', 'postal', null, undefined, '']) expect(isLocationSource(source)).toBe(false)
  })
  it('rejects responses that did not apply the selected source', () => {
    expect(sourceResponseMatches('ip_estimate', {})).toBe(false)
    expect(sourceResponseMatches('ip_estimate', {coordinate_source: 'all'})).toBe(false)
    expect(sourceResponseMatches('ip_estimate', {coordinate_source: 'ip_estimate'})).toBe(true)
    expect(sourceResponseMatches('all', {})).toBe(true)
  })
  it('never replaces missing source-filtered counts with estimates', () => {
    expect(sourceRangeLabel(null, false)).toBe('Unavailable')
    expect(sourceRangeLabel(-1, false)).toBe('Unavailable')
    expect(sourceRangeLabel(0, false)).toBe('0')
    expect(sourceRangeLabel(12, true)).toBe('Calculating…')
  })
})
