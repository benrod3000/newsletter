import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import LoginPage from './LoginPage'
import { signupDestination, takeSetup } from '../lib/signup-setup'

import { exchangeWordPressLogin } from '../lib/api'

export default function WordPressContinue() {
  const request = useRef(null)
  const navigate = useNavigate()
  const setAuth = useAuthStore(s => s.setAuth)
  const [pending, setPending] = useState('')
  const [retryPath, setRetryPath] = useState('')

  useEffect(() => {
    let active = true
    const failed = () => {
      if (active) setRetryPath(takeSetup() === 'wordpress' ? '/login?setup=wordpress' : '/login')
    }
    // React can repeat effects during mounting. Redeem this cookie only once.
    request.current ??= exchangeWordPressLogin()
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
        failed()
        return
      }
      setAuth({ token, workspaceId, email, role })
      navigate(signupDestination(takeSetup(), role), { replace: true })
    }).catch(failed)
    return () => { active = false }
  }, [navigate, setAuth])

  if (pending) return <LoginPage pendingChallenge={pending} />
  return (
    <main className="min-h-[70vh] flex items-center justify-center p-6">
      {retryPath ? <div role="alert">
        <h1 className="text-2xl font-bold">We couldn’t finish signing you in.</h1>
        <p className="my-4">Your workspace may already be ready. Try signing in again.</p>
        <Link className="underline" to={retryPath} replace>Go to sign in</Link>
      </div> : <p role="status">Opening your workspace…</p>}
    </main>
  )
}
