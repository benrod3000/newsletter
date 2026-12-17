import { useEffect, useRef, useState } from 'react'
import { GitCompare, RefreshCw } from 'lucide-react'
import { subscribersAPI } from '../lib/api'
import WorkspaceTourPlanner from './WorkspaceTourPlanner'
import AudienceMediaKit from './AudienceMediaKit'
import { PrintEvidenceButton } from './AudienceReport'
import { buildMarketPrintReport } from '../lib/audience-report'

type Location = {lat:number;lng:number;radius:number;city?:string;state?:string}
type Result = {areas:{matched:number;email_eligible:number}[];unique_matched:number;unique_email_eligible:number;overlapping_email_eligible:number;repeated_email_matches:number;coordinate_source:string}
const count=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0
export function validComparison(value:unknown, length:number, source:string):value is Result {
  if(!value || typeof value!=='object') return false
  const r=value as Result
  if(r.coordinate_source!==source || !Array.isArray(r.areas)||r.areas.length!==length||
    !r.areas.every(a=>a&&count(a.matched)&&count(a.email_eligible)&&a.email_eligible<=a.matched)||
    ![r.unique_matched,r.unique_email_eligible,r.overlapping_email_eligible,r.repeated_email_matches].every(count)) return false
  const matched=r.areas.reduce((s,a)=>s+a.matched,0)
  const eligible=r.areas.reduce((s,a)=>s+a.email_eligible,0)
  return r.unique_matched<=matched && r.unique_matched>=Math.max(0,...r.areas.map(a=>a.matched)) &&
    r.unique_email_eligible<=r.unique_matched && r.unique_email_eligible>=Math.max(0,...r.areas.map(a=>a.email_eligible)) &&
    r.unique_email_eligible+r.repeated_email_matches===eligible &&
    r.overlapping_email_eligible<=r.unique_email_eligible && r.overlapping_email_eligible<=r.repeated_email_matches &&
    r.repeated_email_matches<=r.overlapping_email_eligible*Math.max(0,length-1)
}
export default function AudienceCompare({workspaceId,locations,source,otherFilters}:{workspaceId:string;locations:Location[];source:string;otherFilters:boolean}) {
  const [result,setResult]=useState<Result|null>(null)
  const [measuredAt,setMeasuredAt]=useState('')
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const request=useRef<AbortController|null>(null)
  useEffect(()=>()=>request.current?.abort(),[])
  async function compare(){
    request.current?.abort()
    const controller=new AbortController()
    request.current=controller
    setLoading(true);setError('');setResult(null)
    try{
      const areas=locations.map(a=>[a.lat,a.lng,a.radius].join(',')).join(';')
      const {data}=await subscribersAPI.geoCompare(workspaceId,{areas,coordinate_source:source},controller.signal)
      if(controller.signal.aborted)return
      if(!validComparison(data,locations.length,source)) throw new Error('Invalid comparison')
      setMeasuredAt(new Date().toISOString())
      setResult(data)
    }catch(err){
      if(!controller.signal.aborted){
        const status=(err as {response?:{status?:number}})?.response?.status
        setError(status===422?'Comparison exceeds the preview limit. Select fewer or smaller areas.':'Comparison unavailable. Try again.')
      }
    }finally{if(!controller.signal.aborted)setLoading(false)}
  }
  return <section aria-label="Audience Compare" className="border border-neutral-200 bg-white p-4 sm:p-6 space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-1"><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brutal-green"><GitCompare size={16} aria-hidden="true"/> Audience Compare</p><h3 className="text-xl font-semibold tracking-tight">Compare your geographic markets.</h3><p className="text-sm text-neutral-600">Applied areas and selected location source. Compare up to five markets, without counting overlapping recipients twice.</p></div>
      <button type="button" onClick={compare} disabled={loading||otherFilters} className="inline-flex gap-2 items-center bg-brutal-yellow border border-brutal-fg px-4 py-3 text-sm font-semibold disabled:opacity-50"><RefreshCw size={15} aria-hidden="true"/>{loading?'Comparing…':result?'Refresh comparison':'Compare applied areas'}</button>
    </div>
    {otherFilters?<p className="text-sm text-neutral-600">Clear search, status and date filters before comparing. This report uses geography and location source only.</p>:<p className="text-xs text-neutral-600">Read-only preview of current records; contacts and permissions can change before a broadcast.</p>}
    {error&&<p role="alert" className="text-sm text-brutal-red">{error}</p>}
    {loading&&<p role="status" className="text-sm text-neutral-600">Calculating full-workspace matches…</p>}
    {result&&!otherFilters&&<div className="space-y-4" aria-live="polite">
      <div className="grid sm:grid-cols-3 gap-3">{[{label:'Unique matched contacts',value:result.unique_matched},{label:'Unique email-eligible contacts',value:result.unique_email_eligible},{label:'Eligible contacts near multiple areas',value:result.overlapping_email_eligible}].map(m=><div key={m.label} className="border border-neutral-200 p-3"><p className="text-xs text-neutral-600">{m.label}</p><p className="text-3xl font-semibold tabular-nums mt-1">{m.value.toLocaleString()}</p></div>)}</div>
      <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr className="border-b border-neutral-200"><th scope="col" className="p-2">Applied area</th><th scope="col" className="p-2 text-right">Matched</th><th scope="col" className="p-2 text-right">Email eligible</th></tr></thead><tbody>{locations.map((loc,i)=><tr key={i} className="border-b border-neutral-200"><th scope="row" className="p-2 font-medium">{[loc.city,loc.state].filter(Boolean).join(', ')||'Area '+(i+1)} <span className="text-xs text-neutral-600">· {loc.radius} mi</span></th><td className="p-2 text-right tabular-nums">{result.areas[i].matched.toLocaleString()}</td><td className="p-2 text-right tabular-nums">{result.areas[i].email_eligible.toLocaleString()}</td></tr>)}</tbody></table></div>
      <p className="text-sm text-neutral-600">{result.repeated_email_matches.toLocaleString()} repeated eligible matches removed from the combined count. Create a list from the applied filter below to work with the matching contacts; broadcast review rechecks eligibility.</p>
      <p className="text-xs text-neutral-600">Saved coordinates may be approximate. These counts are not predicted sales, attendance or delivery.</p>
      <PrintEvidenceButton label="Print market report / save PDF" buildReport={()=>{if(!validComparison(result,locations.length,source))throw new Error('Invalid market evidence');return buildMarketPrintReport(result,locations,measuredAt)}}/>
      <WorkspaceTourPlanner locations={locations} result={result} measuredAt={measuredAt}/>
      <AudienceMediaKit key={measuredAt} workspaceId={workspaceId} market={{result,locations,measuredAt}}/>
    </div>}
  </section>
}
