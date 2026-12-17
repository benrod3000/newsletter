import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Download, ExternalLink, Route } from 'lucide-react'
import { marketName, stopContactLink, tourReport, type TourLocation, type TourComparison } from '../lib/tour-plan'

export default function WorkspaceTourPlanner({locations,result,measuredAt}:{locations:TourLocation[];result:TourComparison;measuredAt:string}) {
  const [title,setTitle]=useState('')
  const [dates,setDates]=useState<string[]>(()=>locations.map(()=> ''))
  const [notice,setNotice]=useState('')
  const ordered=locations.map((loc,i)=>({loc,i,date:dates[i]||''})).sort((a,b)=>a.date&&b.date?a.date.localeCompare(b.date)||a.i-b.i:a.date?-1:b.date?1:a.i-b.i)
  function download(){
    try{
      const blob=new Blob([tourReport(locations,result,dates,title,measuredAt)],{type:'text/plain;charset=utf-8'})
      const url=URL.createObjectURL(blob)
      const link=document.createElement('a')
      link.href=url;link.download='veloce-tour-plan.txt'
      document.body.appendChild(link);link.click();link.remove()
      window.setTimeout(()=>URL.revokeObjectURL(url),1000)
      setNotice('Aggregate tour plan prepared.')
    }catch{setNotice('Could not prepare the report. Try again.')}
  }
  return <section aria-label="Tour Planner" className="border border-neutral-200 bg-neutral-50 p-4 sm:p-5 space-y-4">
    <div className="space-y-1"><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brutal-green"><Route size={16} aria-hidden="true"/> Tour Planner</p><h3 className="text-xl font-semibold tracking-tight">Turn these markets into a plan.</h3><p className="text-sm text-neutral-600">Name the tour, add optional event dates and review each stop's audience. Dates are notes only and do not schedule a broadcast.</p></div>
    <label className="block text-sm font-medium">Plan name<input value={title} onChange={e=>{setTitle(e.target.value);setNotice('')}} maxLength={100} placeholder="e.g. West Coast spring tour" className="block w-full border border-neutral-300 bg-white p-2 mt-1 text-sm"/></label>
    <div className="space-y-2">{ordered.map(({loc,i})=><div key={i} className="border border-neutral-200 bg-white p-3 flex flex-wrap items-center gap-3">
      <div className="flex-1 min-w-[155px]"><p className="text-sm font-semibold">{marketName(loc,i)} · {loc.radius} mi</p><p className="text-xs text-neutral-600 mt-1">{result.areas[i].email_eligible.toLocaleString()} email eligible · {result.areas[i].matched.toLocaleString()} matched</p></div>
      <label className="text-xs font-medium"><span className="flex items-center gap-1"><CalendarDays size={13} aria-hidden="true"/> Event date</span><input type="date" aria-label={'Event date for '+marketName(loc,i)+' (area '+(i+1)+')'} value={dates[i]||''} onChange={e=>{setDates(prev=>prev.map((d,index)=>index===i?e.target.value:d));setNotice('')}} className="block border border-neutral-300 p-2 mt-1 bg-white text-sm"/></label>
      <Link to={stopContactLink(loc,result.coordinate_source)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-brutal-green underline underline-offset-2">Review stop contacts <ExternalLink size={13} aria-hidden="true"/><span className="sr-only"> (opens a new tab)</span></Link>
    </div>)}</div>
    <div className="border-t border-neutral-200 pt-3 flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-sm font-semibold">{result.unique_email_eligible.toLocaleString()} unique email-eligible contacts across all stops</p><p className="text-xs text-neutral-600 mt-1">Combined announcement: use the applied filter's list action below. Individual stops: review contacts in a new tab. Preview only; not scheduled.</p></div>
      <button type="button" onClick={download} className="inline-flex items-center gap-2 border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold"><Download size={15} aria-hidden="true"/> Download tour plan</button>
    </div>
    {notice&&<p role="status" className="text-xs text-neutral-600">{notice}</p>}
    <p className="text-xs text-neutral-600">Plan notes are temporary and reset when the comparison is refreshed or changed. Download the aggregate report to keep them. No new contacts, lists or broadcasts are created automatically.</p>
  </section>
}
