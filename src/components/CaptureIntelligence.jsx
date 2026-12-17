import { useEffect, useState } from 'react'
import { BarChart3, MapPin, ShieldCheck, RefreshCw } from 'lucide-react'
import { widgetsAPI } from '../lib/api'

const sources = [
  ['ip_estimate','IP-derived location'],
  ['browser_reported','Device location shared'],
  ['disabled','Location collection disabled'],
  ['unavailable','Location unavailable'],
  ['unknown','Unknown historical source'],
]
const isCount = n => Number.isSafeInteger(n) && n >= 0
export function validCaptureReport(r,id,days) {
  if(!r || r.widget_id!==id || r.period?.days!==days) return false
  if(!Number.isFinite(Date.parse(r.period.start)) || !Number.isFinite(Date.parse(r.period.end)) || Date.parse(r.period.end)-Date.parse(r.period.start)!==days*86400000) return false
  const n=r.submission_rows,linked=r.distinct_linked_contacts,unlinked=r.unlinked_submission_rows
  return [n,linked,unlinked,r.current_email_eligible,r.current_contacts_with_coordinates,r.submission_coordinate_pairs].every(isCount) &&
    unlinked<=n && linked<=n-unlinked && r.current_email_eligible<=linked &&
    r.current_contacts_with_coordinates<=linked && r.submission_coordinate_pairs<=n &&
    sources.every(([key])=>isCount(r.location_sources?.[key])) &&
    sources.reduce((sum,[key])=>sum+r.location_sources[key],0)===n
}
export default function CaptureIntelligence({workspaceId,widgetId,days}) {
  const [version,setVersion]=useState(0)
  const [state,setState]=useState(null)
  const key=JSON.stringify([workspaceId,widgetId,days,version])
  const current=state?.key===key?state:null
  useEffect(()=>{
    const controller=new AbortController()
    widgetsAPI.intelligence(workspaceId,widgetId,days,controller.signal).then(({data})=>{
      if(controller.signal.aborted)return
      if(!validCaptureReport(data,widgetId,days))throw new Error('Invalid capture report')
      setState({key,data})
    }).catch(error=>{
      if(!controller.signal.aborted)setState({key,error:error?.response?.status===422?'Report exceeds the preview limit. Choose a shorter reporting window.':'Capture intelligence is unavailable. Try refreshing.'})
    })
    return ()=>controller.abort()
  },[workspaceId,widgetId,days,key])
  const r=current?.data
  const metrics=r?[
    {label:'Stored submission rows',value:r.submission_rows,detail:'Repeated submissions are counted separately.',icon:BarChart3},
    {label:'Distinct linked contacts',value:r.distinct_linked_contacts,detail:'Current contacts linked to these submissions.',icon:BarChart3},
    {label:'Currently email eligible',value:r.current_email_eligible,detail:'Confirmed and permitted under current sending rules.',icon:ShieldCheck},
    {label:'Linked contacts with coordinates',value:r.current_contacts_with_coordinates,detail:'Current valid numeric pairs; not verified addresses.',icon:MapPin},
  ]:[]
  return <section aria-label="Capture intelligence" className="border-t border-neutral-200 bg-neutral-50 p-4 sm:p-5 space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-widest text-brutal-green">Capture Intelligence</p><h4 className="text-lg font-semibold tracking-tight mt-1">What did this form collect?</h4><p className="text-xs text-neutral-600 mt-1">Last {days} days of stored submissions, with current linked-contact evidence.</p></div>
      <button type="button" onClick={()=>setVersion(v=>v+1)} className="inline-flex gap-1 items-center min-h-10 text-sm font-medium text-brutal-green underline"><RefreshCw size={14} aria-hidden="true"/> Refresh intelligence</button>
    </div>
    {!current && <p role="status" className="text-sm text-neutral-600">Loading capture intelligence…</p>}
    {current?.error && <p role="alert" className="text-sm text-brutal-red">{current.error}</p>}
    {r&&<>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">{metrics.map(m=><div key={m.label} className="border border-neutral-200 bg-white p-3 min-w-0"><p className="text-xs font-medium flex items-center gap-1"><m.icon size={14} aria-hidden="true" className="shrink-0 text-brutal-green"/>{m.label}</p><p className="text-2xl font-semibold tabular-nums mt-2">{m.value.toLocaleString()}</p><p className="text-xs text-neutral-600 mt-1">{m.detail}</p></div>)}</div>
      <div className="border border-neutral-200 bg-white p-3 sm:p-4 space-y-3">
        <h5 className="text-sm font-semibold">Submission location sources</h5>
        <p className="text-xs text-neutral-600">Each stored submission has one recorded source label. IP-derived location may contain only coarse geographic information.</p>
        {sources.map(([k,label])=><div key={k}><div className="flex justify-between gap-2 text-sm"><span>{label}</span><span className="tabular-nums font-semibold">{r.location_sources[k].toLocaleString()}</span></div>{r.submission_rows>0&&<progress className="block w-full h-2 mt-1 accent-brutal-green" max={r.submission_rows} value={r.location_sources[k]} aria-label={label}/>}</div>)}
        <p className="text-xs text-neutral-600">{r.submission_coordinate_pairs.toLocaleString()} stored submissions have valid coordinate pairs. {r.unlinked_submission_rows.toLocaleString()} submission rows have no current linked contact.</p>
      </div>
      <p className="text-xs text-neutral-600">Linked contacts may have existed before the form submission or be linked to other forms. These counts do not measure new acquisitions, attributed confirmations, unique visitors or delivery. Current contact permissions and coordinates may change.</p>
      <p className="text-xs text-neutral-600">Aggregate report only. No email addresses, contact identifiers or raw IP addresses are returned. Window: {new Date(r.period.start).toLocaleDateString()} to {new Date(r.period.end).toLocaleDateString()}.</p>
    </>}
  </section>
}
