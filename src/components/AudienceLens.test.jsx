import { describe, expect, it } from 'vitest'
import { selectLensAudience } from './AudienceLens'

const sample = [
  { id: 'eligible', latitude: 30.2672, longitude: -97.7431, status: 'Eligible', coordinate_source: 'ip_estimate' },
  { id: 'optout', latitude: 30.2672, longitude: -97.7431, status: 'Unsubscribed', coordinate_source: 'ip_estimate' },
  { id: 'device', latitude: 30.2672, longitude: -97.7431, status: 'Eligible', coordinate_source: 'browser_reported' },
  { id: 'unknown', latitude: 30.2672, longitude: -97.7431, status: 'Eligible', coordinate_source: null },
  { id: 'distant', latitude: 32, longitude: -97.7431, status: 'Eligible', coordinate_source: 'ip_estimate' },
  { id: 'missing', latitude: null, longitude: null, status: 'Eligible', coordinate_source: null },
]
describe('Audience Lens selection', () => {
  it('applies radius, source and permission in order', () => {
    const result = selectLensAudience(sample, 5, 'ip_estimate')
    expect(result.inRange).toHaveLength(4)
    expect(result.matching).toHaveLength(2)
    expect(result.eligible.map(c=>c.id)).toEqual(['eligible'])
  })
  it('distinguishes unknown coordinate source from missing coordinates', () => {
    expect(selectLensAudience(sample, 5, 'unknown').eligible.map(c=>c.id)).toEqual(['unknown'])
    expect(selectLensAudience(sample, 5, 'all').eligible.map(c=>c.id)).toEqual(['eligible','device','unknown'])
  })
})
