import { useEffect, useState, type ComponentProps } from 'react'
import { widgetsAPI } from '../lib/api'
import FormInstall from './FormInstall'

type Props = ComponentProps<typeof FormInstall> & { workspaceId:string; owner:boolean }
type SummaryProps = { workspaceId:string; owner:true; widgetId:string; summary:true }
type Challenge = {name:string; value:string; expires:number}

export default function PlacementInstall({workspaceId,owner,...props}:Props|SummaryProps) {
  const summary='summary' in props
  const [loadState,setLoadState]=useState('Checking approval…')
  const [attempt,setAttempt]=useState(0)
  const [active,setActive] = useState<Props['placement']>()
  const [ready,setReady] = useState(false)
  const [origin,setOrigin] = useState('')
  const [proof,setProof] = useState<Challenge>()
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const {widgetId} = props
  useEffect(()=>{
    if (!owner) return
    let current = true
    async function read() {
      try {
        const {data} = await widgetsAPI.placement(workspaceId,widgetId,'status')
        if (current && data.status === 'ready') {
          setActive(data.data)
          if (data.pending) {
            setOrigin(data.pending.origin)
            setProof(data.pending)
          }
          setReady(true)
        } else if (current) setLoadState(data.status==='disabled'?'Site verification is disabled.':'Approval status unavailable.')
      } catch { if (current) setLoadState('Approval status unavailable.') }
    }
    void read()
    return ()=>{ current=false }
  },[owner,workspaceId,widgetId,attempt])

  async function change(action:'issue'|'verify'|'cancel'|'revoke') {
    if (busy || (action==='revoke' && !window.confirm('Remove site approval and cancel pending verification for this form?'))) return
    setBusy(true)
    setMessage('')
    try {
      const {data} = await widgetsAPI.placement(workspaceId,widgetId,action,origin.trim(),action==='cancel'?proof?.value:undefined)
      switch(data.status) {
        case 'issued': setProof(data.data); break
        case 'cancelled':
          setProof(undefined)
          setOrigin('')
          setMessage('Pending verification cancelled. You can remove that TXT record.')
          break
        case 'retry': setMessage('DNS lookup failed. Try again shortly.'); break
        case 'approved':
        case 'revoked':
          setActive(data.data)
          setProof(undefined)
          setOrigin('')
          setMessage(data.status==='approved'?'Site approved for 30 days. You can remove the TXT record.':'Site approval removed.')
          break
        case 'pending': setMessage('Record not visible yet. Check the name and value, then try again.'); break
        case 'limited': setMessage('Too many checks. Wait a minute and try again.'); break
        case 'invalid': setMessage(proof?'Request a fresh record and replace the old value.':'Enter an HTTPS site without a page path.'); break
        case 'unavailable':
          if (action==='verify' && proof && proof.expires <= Date.now()) {
            setMessage('This record expired. Choose Replace record to get a new value.')
            break
          }
          setMessage('Verification may have changed. Reopen installation to check status.')
          break
        default: setMessage('Could not confirm the change. Reopen installation to check status.')
      }
    } catch { setMessage('Connection interrupted. Reopen installation to check status.') }
    finally { setBusy(false) }
  }
  if (summary && !ready) return <div className="text-sm" role="status">{loadState}
    {loadState==='Approval status unavailable.' && <button type="button" className="ml-3 underline min-h-11"
      onClick={()=>{setLoadState('Checking approval…');setAttempt(n=>n+1)}}>Retry</button>}
  </div>
  const placement = ready ? active : 'placement' in props ? props.placement : undefined
  return <>
    {owner && ready && <details className="border-2 border-brutal-fg p-4 mb-4">
      <summary className="font-bold cursor-pointer">{summary ? (active?.origin?'Approved · '+active.origin:'No approved site') : 'Site verification'+(active?.origin?' · '+active.origin:'')}
        {summary && proof && <span className="block text-sm font-normal break-all">Pending verification · {origin}</span>}</summary>
      <fieldset disabled={busy} className="space-y-3 mt-3 text-sm min-w-0">
        <p>Approve one site for theme matching for 30 days. Verifying another site replaces the current approval.</p>
        <label className="block">Website origin
          <input className="block w-full p-2 border-2 border-brutal-fg" type="url" placeholder="https://www.example.com" readOnly={!!proof} value={origin}
            onChange={e=>{setOrigin(e.target.value);setProof(undefined);setMessage('')}} />
        </label>
        {proof && <div className="space-y-2 break-all">
          <p>Add this TXT record in your DNS settings. Verify by {new Date(proof.expires).toLocaleTimeString()}.</p>
          <div>Name <code>{proof.name}</code></div>
          <div>Value <code>{proof.value}</code></div>
          <button type="button" className="font-bold underline min-h-11" onClick={()=>change('verify')}>Verify record</button>
        </div>}
        <button type="button" disabled={!origin.trim()} className="font-bold underline min-h-11 mr-4" onClick={()=>change('issue')}>{proof?'Replace record':'Get TXT record'}</button>
        {proof && <button type="button" className="underline min-h-11 mr-4" onClick={()=>change('cancel')}>Cancel pending verification</button>}
        {active && <button type="button" className="underline min-h-11" onClick={()=>change('revoke')}>Revoke approved site</button>}
      </fieldset>
      <p role="status">{busy?'Checking…':message}</p>
    </details>}
    {!('summary' in props) && <FormInstall {...props} key={placement?.origin || 'standard'} placement={placement}/>}
  </>
}
