import { createElement, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Turnstile from './Turnstile'

export default function WordPressRegistration({ result, confirm, Challenge = Turnstile }) {
  const [name, setName] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [token, setToken] = useState('')
  const [stage, setStage] = useState('ready')
  const busy = useRef(false)
  const signIn = <Link className="underline" to="/login?setup=wordpress">Sign in to Veloce</Link>
  if (['sign-in-to-link', 'require-totp', 'continue-login'].includes(result?.step)) {
    return <div role="status">You already have an account. {signIn} to continue with your existing workspace.</div>
  }
  if (result?.step !== 'confirm-signup' || !result.email || !result.subject || !result.ticket || stage === 'failed') {
    return <div role="alert">We couldn’t confirm this signup. {signIn} or restart from WordPress.</div>
  }
  if (stage === 'done') return <p role="status">Confirmation accepted. Continue to Capture Forms.</p>
  const pending = stage === 'pending'
  async function submit(event) {
    event.preventDefault()
    if (!agreed || !token || !name.trim() || busy.current) return
    busy.current = true
    setStage('pending')
    try {
      const outcome = await confirm({
        subject: result.subject, email: result.email, ticket: result.ticket,
        name: name.trim(), confirmed: true, turnstile_token: token,
      })
      setStage(outcome === true ? 'done' : 'failed')
    } catch {
      setStage('failed')
    }
  }
  return <form onSubmit={submit} className="space-y-5">
    <h1 className="text-3xl font-heading">Set up your workspace</h1>
    <p className="break-words">You’re using {result.email} from WordPress.com. Veloce won’t ask for access to your site.</p>
    <label className="block">Workspace name
      <input required maxLength={80} disabled={pending} value={name} onChange={e => setName(e.target.value)}
        className="block w-full border p-3 bg-white mt-1" placeholder="Your band, brand or organization" />
    </label>
    <label className="flex gap-2 items-start">
      <input type="checkbox" required disabled={pending} checked={agreed} className="mt-1"
        onChange={e => setAgreed(e.target.checked)} />
      <span>Create my Veloce workspace and link this WordPress.com account. I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer" className="underline">terms</a> and have read the <a href="/privacy" target="_blank" rel="noopener noreferrer" className="underline">privacy notice</a>.</span>
    </label>
    {createElement(Challenge, {
      onVerify: setToken,
      onExpire: () => setToken(''),
      onError: () => { setToken(''); setStage('challenge-error') },
    })}
    {stage === 'challenge-error' && !token && <p role="alert">Security check unavailable. Try again before continuing.</p>}
    <button disabled={!token || !name.trim() || !agreed || pending} className="w-full bg-brutal-yellow p-3 font-bold disabled:opacity-50">
      {pending ? 'Creating workspace…' : 'Create workspace'}
    </button>
    <p className="text-sm">Next, copy a form link from Capture Forms and paste it into your WordPress block.</p>
    {signIn}
  </form>
}
