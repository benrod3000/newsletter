const key = 'veloce:wordpress-setup'
export function isWordPressEntry(search, hash = '') {
  const query = new URLSearchParams(search)
  if (query.get('setup') === 'wordpress') return true
  if (!query.has('oauth_error') && new URLSearchParams(hash.slice(1)).get('requires_totp') !== 'true') return false
  return pendingSetup()
}

export function rememberSetup(enabled) {
  try {
    if (enabled) sessionStorage.setItem(key, String(Date.now() + 600000))
    else sessionStorage.removeItem(key)
  } catch { /* Storage may be disabled. Sign-in still works. */ }
}

export function pendingSetup() {
  try { return Number(sessionStorage.getItem(key)) > Date.now() }
  catch { return false }
}

export function destination(setup) {
  return setup ? '/dashboard/widgets' : '/dashboard'
}
