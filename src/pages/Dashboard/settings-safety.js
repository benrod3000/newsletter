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

// The provider-status endpoint cannot establish successful delivery. SES reports
// field presence separately. Other providers may restrict status checks.
export function providerEvidence(status, savedProvider) {
  if (!status || status.provider !== savedProvider || typeof status.configured !== 'boolean') return {label:'Status unavailable',detail:'Refresh to check the saved configuration.'}
  if (status.sandbox_mode === true) return {label:'Sandbox is on',detail:'Broadcasts are simulated. No provider check was run and test emails are disabled.'}
  if (!status.configured) return {label:'Setup needs attention',detail:'Review the saved credentials and sender requirements.'}
  if (status.provider === 'ses') return {label:'Required SES fields present',detail:'Credentials and sender verification require a test send. Field presence alone is not proof of readiness.'}
  if (status.key_valid === false) return {label:'Key check unsuccessful',detail:'Review the saved key and its permissions. Restricted keys may not support every status check.'}
  if (status.key_valid !== true) return {label:'Configured; key check unavailable',detail:'The saved configuration is present, but its key could not be checked.'}
  if (status.sender_verified === true && status.provider === 'resend') return {label:'Key and sending domain verified',detail:(status.platform_key ? 'Using the shared platform account. ' : '')+'Check your inbox after a test to confirm delivery.'}
  return {label:'Key check passed',detail:(status.platform_key === true ? 'Using the shared platform account. ' : '')+'Sender verification and delivery are not established by this check. Test the saved configuration.'}
}
