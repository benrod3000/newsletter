import { describe, expect, it } from 'vitest'
import { selectLensAudience } from './AudienceLens'

const sample = [
  { id: 'eligible', latitude: 34.0522, longitude: -118.2437, status: 'Eligible', coordinate_source: 'ip_estimate' },
  { id: 'optout', latitude: 34.0522, longitude: -118.2437, status: 'Unsubscribed', coordinate_source: 'ip_estimate' },
  { id: 'device', latitude: 34.0522, longitude: -118.2437, status: 'Eligible', coordinate_source: 'browser_reported' },
  { id: 'unknown', latitude: 34.0522, longitude: -118.2437, status: 'Eligible', coordinate_source: null },
  { id: 'distant', latitude: 32, longitude: -118.2437, status: 'Eligible', coordinate_source: 'ip_estimate' },
  { id: 'missing', latitude: null, longitude: null, status: 'Eligible', coordinate_source: null },
]
describe('Audience Lens selection', () => {
  it('applies radius, source and permission in order', () => {
    const result = selectLensAudience(sample, 5, 'ip_estimate')
    expect(result.inRange).toHaveLength(4)
    expect(result.matching).toHaveLength(2)
    expect(result.eligible.map(c=>c.id)).toEqual(['eligible'])
  })
  it('counts each eligible clicker once and ignores clicks outside the selection', () => {
    const contacts = sample.map(c => ({ ...c, history: [{ clicked: true }, { clicked: true }] }))
    expect(selectLensAudience(contacts, 5, 'ip_estimate').clicked.map(c => c.id)).toEqual(['eligible'])
  })
  it('distinguishes unknown coordinate source from missing coordinates', () => {
    expect(selectLensAudience(sample, 5, 'unknown').eligible.map(c=>c.id)).toEqual(['unknown'])
    expect(selectLensAudience(sample, 5, 'all').eligible.map(c=>c.id)).toEqual(['eligible','device','unknown'])
  })
})
