const WRITABLE = ['logo_url', 'brand_colors', 'custom_domain', 'sender_name', 'sender_email', 'email_provider', 'fallback_provider', 'ses_region', 'ses_from_email', 'twilio_account_sid', 'twilio_phone_number']
const SECRETS = ['ses_access_key', 'ses_secret_key', 'twilio_auth_token', 'sendgrid_api_key', 'resend_api_key']

export function buildBrandingPatch(current, baseline) {
  if (!baseline) return {}
  const patch = {}
  for (const field of WRITABLE) {
    if (!Object.hasOwn(baseline, field) || current[field] === undefined) continue
    if (JSON.stringify(current[field]) !== JSON.stringify(baseline[field])) {
      // The UI displays empty defaults for null text values. Avoid a spurious write.
      if (current[field] === '' && baseline[field] == null) continue
      patch[field] = current[field]
    }
  }
  for (const field of SECRETS) {
    const value = current[field]
    if (value === null || (typeof value === 'string' && value.trim())) patch[field] = value
  }
  return patch
}

export function settingsError(error, fallback) {
  const body = error?.response?.data?.error
  return typeof body === 'string' ? body : body?.message || error?.message || fallback
}
