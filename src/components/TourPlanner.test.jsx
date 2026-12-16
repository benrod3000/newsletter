import { describe, expect, it } from 'vitest'
import { planTour } from './TourPlanner'

const stops = [
  { id: 'one', name: 'One', lat: 33, lng: -117 },
  { id: 'two', name: 'Two', lat: 33.1, lng: -117 },
  { id: 'three', name: 'Three', lat: 35, lng: -117 },
]
const contacts = [
  { id: 'a', latitude: 33, longitude: -117, status: 'Eligible' },
  { id: 'b', latitude: 35, longitude: -117, status: 'Eligible' },
  { id: 'c', latitude: 33, longitude: -117, status: 'Unsubscribed' },
  { id: 'd', latitude: null, longitude: null, status: 'Eligible' },
]
describe('tour audience planning', () => {
  it('deduplicates recipients across stops, excludes opt-outs and missing coordinates', () => {
    const result = planTour(contacts, stops, 20)
    expect(result.results.map(s=>s.eligible)).toEqual([1,1,1])
    expect(result.uniqueIds).toEqual(['a','b'])
    expect(result.overlaps).toBe(1)
    expect(result.repeated).toBe(1)
  })
  it('does not treat no stops as all contacts', () => {
    expect(planTour(contacts, [], 20).uniqueIds).toEqual([])
  })
})
