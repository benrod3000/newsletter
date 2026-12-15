// Keep temporary applied map filters scoped to the signed-in account and
// workspace, in the current browser tab. The old global key is never imported.
export function radiusStorageKey(workspaceId, email) {
  if (!workspaceId || !email) return null
  return `veloce:contacts-radius:v2:${encodeURIComponent(workspaceId)}:${encodeURIComponent(email.trim().toLowerCase())}`
}

export function normalizeRadiusFilter(value) {
  const locations = value?.locations
  if (!Array.isArray(locations) || !locations.length || locations.length > 5) return null
  const normalized = []
  for (const location of locations) {
    if (!location || typeof location !== 'object') return null
    const { lat, lng, radius = 10 } = location
    if (!Number.isFinite(lat) || Math.abs(lat) > 90 ||
        !Number.isFinite(lng) || Math.abs(lng) > 180 ||
        !Number.isFinite(radius) || radius < 1 || radius > 100) return null
    const label = (key) => typeof location[key] === 'string' ? location[key].slice(0, 160) : ''
    normalized.push({ lat, lng, radius, city: label('city'), state: label('state'), zip: label('zip') })
  }
  return { locations: normalized }
}

export function readRadiusFilter(key) {
  if (!key) return null
  try {
    return normalizeRadiusFilter(JSON.parse(sessionStorage.getItem(key)))
  } catch { return null }
}

export function writeRadiusFilter(key, filter) {
  if (!key) return
  try {
    const normalized = normalizeRadiusFilter(filter)
    if (normalized) sessionStorage.setItem(key, JSON.stringify(normalized))
    else sessionStorage.removeItem(key)
  } catch { /* blocked storage must not prevent filtering */ }
}
