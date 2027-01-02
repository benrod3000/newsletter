import { useEffect, useState } from 'react'
import { subscribersAPI } from '../lib/api'
import { EmailReceipt, SignalNote } from './FormEmailActivity'
import { MapPin, Globe } from 'lucide-react'

const SOURCES = {
  ip_estimate: 'IP-derived estimate',
  browser_reported: 'Visitor-shared device location',
  unavailable: 'Location unavailable',
  disabled: 'Collection disabled',
}
function value(v) { return typeof v === 'string' && v.trim() ? v : null }
function point(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
    ? [lat.toFixed(3), lng.toFixed(3)].join(', ') : null
}
function Field({ label, value: val }) {
  return val == null ? null : <div className="flex justify-between gap-3 text-xs py-1"><dt className="text-neutral-600 shrink-0">{label}</dt><dd className="text-right font-medium break-all">{val}</dd></div>
}
function Submission({ record, includesIp }) {
  const network = record.ip_context && typeof record.ip_context === 'object' && !Array.isArray(record.ip_context) ? record.ip_context : null
  const source = Object.hasOwn(SOURCES, record.location_source) ? SOURCES[record.location_source] : 'Source unknown (legacy)'
  const date = record.created_at && !Number.isNaN(Date.parse(record.created_at)) ? new Date(record.created_at).toLocaleString() : 'Date unavailable'
  return <article className="border border-neutral-200 rounded-sm p-3 space-y-3">
    <div className="flex items-start justify-between gap-2"><span className="font-semibold text-sm">{source}</span><time className="text-xs text-neutral-600 text-right">{date}</time></div>
    <EmailReceipt record={record} />
    <div>
      <h5 className="flex items-center gap-1.5 text-xs font-semibold mb-1"><Globe size={14} aria-hidden="true"/> Network location (approximate)</h5>
      {network ? <dl>
        <Field label="City" value={value(network.city)}/>
        <Field label="Region" value={value(network.region)}/>
        <Field label="Country" value={value(network.country)}/>
        <Field label="Postal code" value={value(network.postal_code)}/>
        <Field label="Continent" value={value(network.continent)}/>
        <Field label="Time zone" value={value(network.timezone)}/>
        <Field label="Estimated coordinates" value={point(network.latitude, network.longitude)}/>
      </dl> : <p className="text-xs text-neutral-600">No independent network geography recorded.</p>}
      {includesIp && <dl><Field label="Observed IP" value={value(record.ip_address) || 'Not recorded'}/></dl>}
    </div>
    <div>
      <h5 className="flex items-center gap-1.5 text-xs font-semibold mb-1"><MapPin size={14} aria-hidden="true"/> Submission location</h5>
      <dl><Field label="Coordinates" value={point(record.latitude, record.longitude) || 'Not recorded'}/><Field label="Postal code" value={value(record.postal_code)}/></dl>
    </div>
  </article>
}
export default function ContactLocationHistory({ workspaceId, subscriberId }) {
  const [state, setState] = useState({ status: 'idle' })
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    subscribersAPI.submissions(workspaceId, subscriberId, controller.signal).then(({ data }) => {
      if (!active) return
      if (!Array.isArray(data?.submissions)) throw new Error('Invalid response')
      setState({ status: 'ready', ...data })
    }).catch(error => { if (active) setState({ status: error?.response?.status === 403 ? 'forbidden' : 'error' }) })
    return () => { active = false; controller.abort() }
  }, [workspaceId, subscriberId, retry])
  return <section className="space-y-3" aria-label="Form submissions">
    <h4 className="text-xs font-bold uppercase tracking-wider text-brutal-muted border-b border-brutal-fg/20 pb-1">Form submissions</h4>
    <p className="text-xs text-neutral-600">Each submission has its own email and location history. A network estimate may reflect a VPN or shared network.</p>
    {state.status === 'idle' && <p role="status" className="text-xs text-neutral-600">Loading submission history…</p>}
    {state.status === 'forbidden' && <p className="text-xs text-neutral-600">Submission details require editor or owner access.</p>}
    {state.status === 'error' && <div className="space-y-1"><p role="status" className="text-xs text-neutral-600">Submission history unavailable.</p><button type="button" className="text-xs font-semibold underline" onClick={() => { setState({ status: 'idle' }); setRetry(n => n+1) }}>Retry</button></div>}
    {state.status === 'ready' && <>
      {!state.submissions.length && <p className="text-xs text-neutral-600">No capture form submissions recorded.</p>}
      {state.submissions.map(record => <Submission key={record.id} record={record} includesIp={state.includes_ip === true}/>)}
      {state.submissions.some(row => row.email_status === 'accepted' || row.email_status === 'unconfirmed') && <SignalNote />}
      {state.has_more && <p className="text-xs text-neutral-600">Showing the 10 most recent submissions.</p>}
    </>}
  </section>
}
