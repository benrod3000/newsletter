// Match the email service's trackedDestination for legacy encoded links.
// Coupon codes share the field but never go through this helper.
export function downloadLink(value) {
  if (typeof value !== 'string') return null
  try {
    const raw = value.trim()
    const web = /^https?:\/\//i
    // Decode a fully encoded URL once. Decoding signed query values can break them.
    const link = web.test(raw) ? raw : decodeURIComponent(raw)
    if (!web.test(link) || Array.from(link).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127)) return null
    const url = new URL(link)
    return url.hostname && !url.username && !url.password ? link : null
  } catch {
    return null
  }
}

// A hint for editors only. Never rewrite signed values or infer a lifetime.
export function mayExpire(value) {
  const link = downloadLink(value)
  if (!link) return false
  const keys = new Set(Array.from(new URL(link).searchParams.keys(), key => key.toLowerCase()))
  return keys.has('x-amz-expires') || keys.has('x-goog-expires') ||
    (keys.has('se') && keys.has('sig')) || (keys.has('expires') && keys.has('signature'))
}
