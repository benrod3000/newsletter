// Coupon codes share the API field but are never links.
export function downloadLink(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value.trim())) return null
  try {
    const url = new URL(value.trim())
    if (url.username || url.password || !url.hostname) return null
    return url.href
  } catch {
    return null
  }
}
