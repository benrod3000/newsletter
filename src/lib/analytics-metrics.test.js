import { describe, expect, it } from 'vitest'
import { coverageMetric, observedRate } from './analytics-metrics'

describe('analytics metric availability', () => {
  it('distinguishes empty and unavailable coverage', () => {
    expect(coverageMetric(0, 0)).toEqual({ part: 0, total: 0, missing: 0, percent: null })
    expect(coverageMetric(null, 100)).toBeNull()
    expect(coverageMetric(101, 100)).toBeNull()
    expect(coverageMetric(80, 100)).toEqual({ part: 80, total: 100, missing: 20, percent: 80 })
  })
  it('requires a positive measured denominator but preserves zero engagement', () => {
    expect(observedRate(0, 0)).toBeNull()
    expect(observedRate(12, undefined)).toBeNull()
    expect(observedRate(0, 10)).toBe(0)
    expect(observedRate(125, 10)).toBe(125)
  })
})
