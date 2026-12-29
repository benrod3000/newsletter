// This tab can request a guide, never a redirect URL or a workspace.
const key = 'veloce:squarespace-setup'

export function signupDestination(selected: boolean, role: string) {
  return selected && (role === 'owner' || role === 'editor')
    ? '/dashboard/widgets?setup=squarespace'
    : '/dashboard'
}

export function rememberSetup(selected: boolean) {
  try {
    if (selected) sessionStorage.setItem(key, String(Date.now()))
    else sessionStorage.removeItem(key)
  } catch {
    // Signup still works if the browser blocks session storage.
  }
}

export function takeSetup() {
  try {
    const time = sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    const age = Date.now() - Number(time)
    return !!time && age >= 0 && age < 15 * 60 * 1000
  } catch {
    return false
  }
}
