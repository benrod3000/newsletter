import {useState,useEffect,useRef} from 'react'
import {FileText} from 'lucide-react'
import {analyticsAPI} from '../lib/api'
import {useAuthStore} from '../stores/authStore'
import {buildMediaKit} from '../lib/media-kit'
import {PrintEvidenceButton} from './AudienceReport'

export default function AudienceMediaKit({overview=null,days=30,workspaceId,market=null,refreshing=false}) {
  const {role}=useAuthStore()
  const [subject,setSubject]=useState('')
  const [purpose,setPurpose]=useState('general')
  const [loaded,setLoaded]=useState(null)
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const [reviewed,setReviewed]=useState('')
  const request=useRef(null)
  useEffect(()=>()=>request.current?.abort(),[])
  async function load(){
    if(role!=='owner'&&role!=='editor')return
    request.current?.abort()
    const controller=new AbortController()
    request.current=controller
    setLoading(true);setLoaded(null);setError('');setReviewed('')
    try{
      const {data:body}=await analyticsAPI.overview(workspaceId,{days},controller.signal)
      if(controller.signal.aborted)return
      const data=body?.data??body
      // Validate the complete reporting window before enabling export.
      buildMediaKit({overview:data,days,subject:'Preview',purpose:'general',market})
      setLoaded(data)
    }catch{
      if(!controller.signal.aborted)setError('Could not load complete audience evidence. Try again.')
    }finally{
      if(!controller.signal.aborted)setLoading(false)
    }
  }
  if(role!=='owner'&&role!=='editor')return null
  const data=overview??loaded
  let report=null
  if(data&&subject.trim()){
    try{report=buildMediaKit({overview:data,days,subject,purpose,market})}catch{/* Invalid or incomplete evidence cannot be exported. */}
  }
  const reviewKey=report?JSON.stringify(report):''
  const accepted=Boolean(reviewKey&&reviewed===reviewKey&&!refreshing)
  return <section aria-label="Audience media kit" className="border border-neutral-200 bg-white p-4 sm:p-5 space-y-4">
    <div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brutal-green"><FileText size={16} aria-hidden="true"/> Audience media kit</p><h3 className="text-xl font-semibold tracking-tight mt-1">Show the value of your owned audience.</h3><p className="text-sm text-neutral-600 mt-1">Prepare a partner-facing document from workspace evidence. No public link, individual contact records or precise coordinates.</p></div>
    <div className="grid sm:grid-cols-2 gap-3">
      <label className="text-sm font-medium">Artist, brand or organization<input maxLength={80} value={subject} onChange={e=>{setSubject(e.target.value);setReviewed('')}} placeholder="Name displayed on report" className="block w-full border border-neutral-300 px-3 py-2 mt-1"/></label>
      <label className="text-sm font-medium">Purpose<select value={purpose} onChange={e=>{setPurpose(e.target.value);setReviewed('')}} className="block w-full border border-neutral-300 px-3 py-2 mt-1 bg-white"><option value="general">Audience introduction</option><option value="booking">Booking and touring</option><option value="partners">Partnerships and sponsorships</option><option value="press">Press and management</option></select></label>
    </div>
    {market&&<><p className="text-xs text-neutral-600">Uses this applied market comparison and a separately loaded {days}-day workspace overview. Smaller and narrow-area cohorts are not disclosed.</p><button type="button" disabled={loading} onClick={load} className="border border-neutral-300 px-3 py-2 text-sm font-semibold disabled:opacity-50">{loading?'Loading evidence…':loaded?'Refresh workspace evidence':'Load workspace evidence'}</button></>}
    {error&&<p role="alert" className="text-sm text-brutal-red">{error}</p>}
    {data&&subject.trim()&&!report&&<p role="alert" className="text-sm text-brutal-red">Complete report evidence is unavailable. Refresh and try again.</p>}
    {refreshing&&<p role="status" className="text-xs text-neutral-600">Refreshing evidence. Review the updated report before exporting.</p>}
    {report&&<div className="border border-neutral-200 p-3 space-y-3">
      <p className="text-xs text-neutral-600">Export preview · rounded lower bounds, counts below 20 withheld.</p>
      {report.sections.map(section=><div key={section.heading} className="space-y-1"><h4 className="font-semibold text-sm">{section.heading}</h4>{section.metrics.map((m,i)=><div key={i} className="flex justify-between gap-3 text-sm"><span>{m.label}</span><span className="font-semibold text-right">{m.value}</span></div>)}</div>)}
      <p className="text-xs text-neutral-600 break-words">Analytics window: {report.period}. Counts can change; not independently certified.</p>
      <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={accepted} disabled={refreshing} onChange={e=>setReviewed(e.target.checked?reviewKey:'')} className="mt-1"/><span>I reviewed the displayed data and have permission to share this report externally.</span></label>
      {accepted&&<PrintEvidenceButton label="Open media kit / save PDF" buildReport={()=>report}/>}
    </div>}
    <p className="text-xs text-neutral-600">The document is prepared in your browser. It is not published or saved to Veloce. Review the PDF before sharing.</p>
  </section>
}
