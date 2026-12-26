import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import LoginPage from './LoginPage'

async function exchange() {
  const response = await fetch('/api/auth/oauth/wordpress/exchange', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error('Signup expired')
  return response.json()
}

export default function WordPressContinue() {
  const request = useRef(null)
  const navigate = useNavigate()
  const setAuth = useAuthStore(s => s.setAuth)
  const [pending, setPending] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    // React can repeat effects during mounting. Redeem this cookie only once.
    request.current ??= exchange()
    request.current.then(data => {
      if (!active) return
      const { step, token, partialToken, workspaceId, email, role } = data
      if (step === 'totp-pending' && !token && typeof partialToken === 'string' && partialToken.trim()) {
        setPending(partialToken)
        return
      }
      if (step !== 'signed-in' || partialToken ||
          ![token, workspaceId, email].every(value => typeof value === 'string' && value.trim()) ||
          !['owner', 'editor', 'viewer'].includes(role)) {
        setFailed(true)
        return
      }
      setAuth({ token, workspaceId, email, role })
      navigate('/dashboard', { replace: true })
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [navigate, setAuth])

  if (pending) return <LoginPage pendingChallenge={pending} />
  return (
    <main className="min-h-[70vh] flex items-center justify-center p-6">
      {failed ? <div role="alert">
        <h1 className="text-2xl font-bold">We couldn’t finish signing you in.</h1>
        <p className="my-4">Your workspace may already be ready. Try signing in again.</p>
        <Link className="underline" to="/login" replace>Go to sign in</Link>
      </div> : <p role="status">Opening your workspace…</p>}
    </main>
  )
}
