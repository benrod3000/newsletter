import { useState } from 'react'
import { ArrowRight, BarChart3, MapPin, ShieldCheck } from 'lucide-react'
import { hasCoordinates, coordinateLabel, type SampleContact } from './AudiencePassport'

type Cohort = 'all' | 'eligible' | 'unconfirmed' | 'unsubscribed' | 'missing' | 'unknown' | 'ip' | 'device'
const cohorts: {id:Cohort;label:string}[] = [
  {id:'all',label:'All contacts'}, {id:'eligible',label:'Email eligible'},
  {id:'unconfirmed',label:'Unconfirmed'}, {id:'unsubscribed',label:'Unsubscribed'},
  {id:'missing',label:'No usable coordinates'}, {id:'unknown',label:'Mapped, source unknown'},
  {id:'ip',label:'IP-derived coordinates'}, {id:'device',label:'Visitor-shared coordinates'},
]
export function healthCohort(contacts: SampleContact[], cohort: Cohort) {
  return contacts.filter(c=>{
    switch(cohort) {
      case 'eligible': return c.status==='Eligible'
      case 'unconfirmed': return c.status==='Unconfirmed'
      case 'unsubscribed': return c.status==='Unsubscribed'
      case 'missing': return !hasCoordinates(c)
      case 'unknown': return hasCoordinates(c) && c.coordinate_source==null
      case 'ip': return hasCoordinates(c) && c.coordinate_source==='ip_estimate'
      case 'device': return hasCoordinates(c) && c.coordinate_source==='browser_reported'
      default: return true
    }
  })
}
export default function AudienceHealth({contacts,onInspect,onExplore,initialCohort='all'}: {contacts:SampleContact[];onInspect:(id:string)=>void;onExplore:()=>void;initialCohort?:Cohort}) {
  const [cohort,setCohort] = useState<Cohort>(initialCohort)
  const total=contacts.length
  const count=(id:Cohort)=>healthCohort(contacts,id).length
  const mapped=total-count('missing')
  const eligible=count('eligible')
  const known=count('ip')+count('device')
  const percent=(n:number)=>total?Math.round(100*n/total):null
  const selected=healthCohort(contacts,cohort)
  const metrics=[
    {label:'Email eligibility',value:eligible,icon:ShieldCheck,description:'Confirmed and eligible in this sample.'},
    {label:'Coordinate coverage',value:mapped,icon:MapPin,description:'Usable saved coordinate pairs, not verified addresses.'},
    {label:'Known coordinate source',value:known,icon:BarChart3,description:'IP-derived or visitor-shared provenance.'},
  ]
  return <section className="space-y-5" aria-label="Audience Health">
    <div className="space-y-2"><p className="text-xs font-semibold uppercase tracking-widest text-brutal-green">Audience Health</p><h2 className="text-2xl sm:text-3xl font-heading">Know what you know.</h2><p className="text-sm text-neutral-600">Measure coverage, permission and location evidence across the same fictional audience. No opaque score or predicted engagement.</p></div>
    <div className="grid sm:grid-cols-3 gap-3">{metrics.map(m=><div key={m.label} className="border border-neutral-200 p-4 space-y-2"><p className="flex gap-2 items-center text-xs font-semibold"><m.icon size={16} aria-hidden="true"/>{m.label}</p><p className="text-3xl font-semibold tabular-nums">{percent(m.value)===null?'Not measured':percent(m.value)+'%'}</p><progress className="w-full h-2 accent-brutal-green" max={total||1} value={m.value} aria-label={m.label}/><p className="text-xs text-neutral-600">{m.value} of {total} contacts. {m.description}</p></div>)}</div>
    <div className="border border-neutral-200 p-4 space-y-3"><h3 className="font-semibold text-sm">Explore a data-quality cohort</h3><p className="text-xs text-neutral-600">These groups overlap: permission and location are separate attributes. Select a group to inspect its records.</p><div className="grid sm:grid-cols-2 gap-2">{cohorts.map(item=><button key={item.id} type="button" aria-pressed={cohort===item.id} onClick={()=>setCohort(item.id)} className={`flex justify-between items-center gap-2 text-left text-sm p-3 border focus-visible:outline-2 ${cohort===item.id?'bg-brutal-yellow border-brutal-fg':'border-neutral-200 hover:bg-neutral-50'}`}><span>{item.label}</span><span className="font-semibold tabular-nums">{count(item.id)}</span></button>)}</div></div>
    <div className="border border-neutral-200"><div className="p-3 bg-neutral-50 border-b border-neutral-200 flex justify-between gap-2"><h3 className="text-sm font-semibold">{cohorts.find(c=>c.id===cohort)?.label}</h3><p className="text-xs text-neutral-600" aria-live="polite">{selected.length} matching contacts</p></div>{!selected.length&&<p className="p-3 text-sm text-neutral-600">No sample contacts match.</p>}{selected.slice(0,6).map(c=><button type="button" key={c.id} onClick={()=>onInspect(c.id)} className="w-full flex justify-between items-center text-left gap-3 p-3 border-b last:border-0 border-neutral-200 hover:bg-neutral-50 focus-visible:outline-2"><div className="min-w-0"><p className="text-sm font-semibold break-all">{c.email}</p><p className="text-xs text-neutral-600">{c.status} · {coordinateLabel(c)}</p></div><ArrowRight size={16} className="shrink-0" aria-hidden="true"/></button>)}<p className="text-xs text-neutral-600 p-3">Showing up to six sample records. Click a record to inspect its Audience Passport.</p></div>
    <div className="border border-neutral-200 p-4 space-y-2"><h3 className="font-semibold text-sm">Use the evidence, not assumptions.</h3><p className="text-sm text-neutral-600">Contacts missing coordinates cannot match a radius. Unknown provenance does not establish accuracy. Unconfirmed or unsubscribed contacts are excluded from the email-eligible group.</p><button type="button" onClick={onExplore} className="text-sm font-semibold text-brutal-green underline">Build a local audience in Audience Lens</button></div>
  </section>
}
