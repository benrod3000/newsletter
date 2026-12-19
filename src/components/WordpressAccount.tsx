import {useEffect,useRef,useState} from 'react'
import {wordpressLink} from '../lib/api'
import {takeWordpressReturn} from '../lib/wordpress-return'

export function authorizationUrl(value?:string){
  try {
    const url=new URL(value || '')
    if(url.origin==='https://public-api.wordpress.com' && url.pathname==='/oauth2/authenticate' &&
      !url.username && !url.password && url.searchParams.getAll('scope').length===1 &&
      url.searchParams.get('scope')==='auth') return url.href
  } catch { /* An invalid destination must never trigger navigation. */ }
  return null
}

export default function WordpressAccount({totp}:{totp:boolean|null}){
  const [status,setStatus]=useState('checking')
  const [message,setMessage]=useState('')
  const [emailOnly,setEmailOnly]=useState(false)
  const [busy,setBusy]=useState(false)
  const [version,setVersion]=useState(0)
  const task=useRef<Promise<{status:string;message:string;emailOnly?:boolean}>|null>(null)
  useEffect(()=>{
    let current=true
    async function check(){
      const back=takeWordpressReturn()
      let note=''
      try {
        if(back){
          const state=back.get('state') || ''
          const code=back.get('code') || ''
          const result=await wordpressLink('finish',{state,code})
          note=result.data.status==='linked'?'Account linked.':code?'Link could not be confirmed. Check the email addresses and try again.':'Link cancelled.'
        }
        const {data}=await wordpressLink('status')
        return {emailOnly:data.emailOnly===true,status:['linked','unlinked','disabled'].includes(data.status)?data.status:'error',message:note}
      } catch {return {status:'error',message:'Could not check the connection. Refresh to confirm its status.'}}
    }
    task.current ??=check()
    void task.current.then(result=>{if(current){setEmailOnly(result.emailOnly===true);setStatus(result.status);setMessage(result.message)}})
    return ()=>{current=false}
  },[version])
  if(status==='disabled') return null
  const linked=status==='linked'
  async function requestCode(){
    if(busy) return
    setBusy(true)
    setMessage('')
    const failed='Could not send a code. Wait a few minutes and try again.'
    try {
      const {data}=await wordpressLink('email',{intent:linked?'unlink':'link'})
      setMessage(data.status==='sent'?'Check your Veloce account email. Enter the eight-digit code here within 10 minutes.':failed)
    } catch { setMessage(failed) }
    finally { setBusy(false) }
  }
  return <section className="border border-neutral-200 bg-white p-4 space-y-3 text-sm" aria-label="WordPress.com account">
    <h3 className="text-lg font-bold">WordPress.com account</h3>
    <p>Link your identity using the same email address. Website access and WordPress.com sign-in are separate and remain unavailable here.</p>
    <p role="status">{status==='checking'?'Checking connection…':status==='error'?'Status unavailable':linked?'Linked':'Not linked'} {message}</p>
    {status==='error' && <button type="button" className="underline" onClick={()=>{task.current=null;setStatus('checking');setVersion(n=>n+1)}}>Refresh connection</button>}
    {(linked || status==='unlinked') && <form className="space-y-3" onSubmit={async event=>{
      event.preventDefault()
      if(busy || totp===null) return
      const form=event.currentTarget
      const fields=new FormData(form)
      const emailCode=String(fields.get('emailCode') || '').trim()
      const password=String(fields.get('password') || '')
      const code=String(fields.get('code') || '')
      form.reset()
      setBusy(true)
      setMessage('')
      try {
        const {data}=await wordpressLink(linked?'unlink':'begin',emailOnly?{emailCode,code}:{password,code})
        if(linked && data.status==='unlinked'){setStatus('unlinked');setMessage('Account disconnected.');return}
        const url=authorizationUrl(data.url)
        if(!linked && data.status==='redirect' && url){window.location.assign(url);return}
        setMessage(emailOnly?'Check your codes or request a fresh email code.':'Check your Veloce credentials or try again later.')
      } catch {setStatus('error');setMessage('Connection interrupted. Refresh to check status.')}
      finally {setBusy(false)}
    }}>
      {emailOnly ? <>
        <button type="button" className="underline min-h-11" disabled={busy} onClick={requestCode}>
          {linked?'Email me an unlink code':'Email me a linking code'}
        </button>
        <label className="block">Email confirmation code
          <input required name="emailCode" inputMode="numeric" pattern="[0-9]{8}" maxLength={8} autoComplete="off" className="block border p-2 w-full"/>
        </label>
      </> : <label className="block">Veloce password
        <input required type="password" name="password" autoComplete="current-password" className="block border p-2 w-full"/>
      </label>}
      {totp && <label className="block">Current authenticator code
        <input required name="code" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" className="block border p-2 w-full"/>
      </label>}
      <button type="submit" disabled={busy || totp===null} className="px-4 min-h-11 font-bold bg-brutal-yellow">{linked?'Unlink WordPress.com':'Continue to WordPress.com'}</button>
    </form>}
  </section>
}
