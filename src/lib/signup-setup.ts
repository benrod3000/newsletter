// A short-lived, same-tab setup choice. Never store a destination URL or a workspace.
const squarespaceKey = 'veloce:squarespace-setup'
const wordpressKey = 'veloce:wordpress-setup'
type Choice = boolean | 'wordpress'

export function wordpressEntry(search: string) {
  const values = new URLSearchParams(search).getAll('setup')
  return values.length === 1 && values[0] === 'wordpress'
}

export function signupDestination(selected: Choice, role: string) {
  if (!selected || (role !== 'owner' && role !== 'editor')) return '/dashboard'
  return selected === 'wordpress' ? '/dashboard/widgets' : '/dashboard/widgets?setup=squarespace'
}

export function rememberSetup(selected: Choice) {
  try {
    sessionStorage.removeItem(squarespaceKey)
    sessionStorage.removeItem(wordpressKey)
    if (selected) sessionStorage.setItem(selected === 'wordpress' ? wordpressKey : squarespaceKey, String(Date.now()))
  } catch {
    // Signup still works if the browser blocks session storage.
  }
}

export function pendingSetup(): Choice {
  try {
    const fresh = (key: string) => {
      const time = sessionStorage.getItem(key)
      const age = Date.now() - Number(time)
      return !!time && age >= 0 && age < 15 * 60 * 1000
    }
    if (fresh(wordpressKey)) return 'wordpress'
    return fresh(squarespaceKey)
  } catch {
    return false
  }
}

export function takeSetup() {
  const selected = pendingSetup()
  rememberSetup(false)
  return selected
}
