export const LOCATION_SOURCES = [
  ['all', 'All location sources'], ['ip_estimate', 'IP-derived estimate'],
  ['browser_reported', 'Visitor-shared coordinates'], ['unknown', 'Unknown source (mapped)'],
  ['missing', 'Missing or invalid coordinates'],
]

export const isLocationSource = value => LOCATION_SOURCES.some(([key]) => key === value)

// During a staged rollout an older backend may ignore the new parameter.
// An unfiltered response must never be treated as the selected audience.
export function sourceResponseMatches(source, payload) {
  return isLocationSource(source) && (source === 'all' || payload?.coordinate_source === source)
}

export function sourceRangeLabel(count, loading) {
  if (loading) return 'Calculating…'
  return Number.isSafeInteger(count) && count >= 0 ? count.toLocaleString() : 'Unavailable'
}
