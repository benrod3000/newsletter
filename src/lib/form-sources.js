export const formSources = {
  "instagram-bio": "Instagram bio",
  "instagram-story": "Instagram Story",
  "facebook": "Facebook",
  "youtube": "YouTube",
  "website": "Website",
  "email": "Email",
  "qr": "QR code"
}

export function readFormSource(params) {
  const values = params.getAll('source')
  return values.length === 1 && Object.hasOwn(formSources, values[0]) ? values[0] : null
}
