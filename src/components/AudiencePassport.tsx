import { useState } from 'react'
import { UserRound, ShieldCheck, MapPin, Fingerprint, ArrowRight } from 'lucide-react'

export type DemoSend = {
  name: string
  date: string
  opened: boolean
  clicked: boolean
}

export type SampleContact = {
  history?: DemoSend[]
  id: string; email: string; latitude: number | null; longitude: number | null;
  status: string; source: string; coordinate_source: string | null
}
export function hasCoordinates(c: SampleContact) {
  return typeof c.latitude === 'number' && Number.isFinite(c.latitude) && Math.abs(c.latitude) <= 90 &&
    typeof c.longitude === 'number' && Number.isFinite(c.longitude) && Math.abs(c.longitude) <= 180
}
export function coordinateLabel(c: SampleContact) {
  if (!hasCoordinates(c)) return 'Not recorded'
  if (c.coordinate_source === 'ip_estimate') return 'IP-derived estimate'
  if (c.coordinate_source === 'browser_reported') return 'Visitor-shared coordinates'
  return 'Unknown historical source'
}
function Field({label, value}: {label:string;value:string}) {
  return <div className="border-t border-neutral-200 flex flex-wrap justify-between gap-2 py-3 text-sm"><dt className="text-neutral-600">{label}</dt><dd className="font-medium text-right break-all">{value}</dd></div>
}
export default function AudiencePassport({contacts, selectedId, onSelect, onExplore}: {contacts:SampleContact[];selectedId:string;onSelect:(id:string)=>void;onExplore:()=>void}) {
  const [search,setSearch] = useState('')
  const visible = contacts.filter(c=>c.email.toLowerCase().includes(search.toLowerCase().trim()))
  const selected = contacts.find(c=>c.id===selectedId) ?? contacts[0]
  const allowed = selected?.status==='Eligible'
  if (!selected) return <p>No sample contacts.</p>
  return <section className="space-y-5" aria-label="Audience Passport">
    <div className="space-y-2"><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brutal-green"><Fingerprint size={16} aria-hidden="true"/> Audience Passport</p><h2 className="text-2xl sm:text-3xl font-heading">More than an email address.</h2><p className="text-sm text-neutral-600">Explore the evidence behind an individual sample contact: acquisition, permission and saved location. Unknown information stays unknown.</p></div>
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3">
      <div className="border border-neutral-200 p-3 space-y-3">
        <label htmlFor="passport-search" className="block text-xs font-semibold">Find a sample contact</label>
        <input id="passport-search" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search sample email" className="w-full border border-neutral-300 px-3 py-2 text-sm"/>
        <p className="text-xs text-neutral-600">{visible.length} matches · showing up to 12</p>
        <div className="max-h-80 overflow-y-auto space-y-1">{visible.slice(0,12).map(c=><button key={c.id} type="button" aria-pressed={selected.id===c.id} onClick={()=>onSelect(c.id)} className={`w-full text-left border p-2 text-xs break-all focus-visible:outline-2 ${selected.id===c.id?'border-brutal-fg bg-brutal-yellow':'border-transparent hover:bg-neutral-50'}`}><span className="font-semibold">{c.email}</span><span className="block mt-1">{c.status}</span></button>)}</div>
      </div>
      <div className="border border-neutral-200 p-4 sm:p-5 space-y-5">
        <div className="flex items-start gap-3"><div className="bg-neutral-100 p-3"><UserRound size={22} aria-hidden="true"/></div><div className="min-w-0"><p className="text-xs text-neutral-600 uppercase tracking-wider">Fictional contact</p><h3 className="font-semibold break-all">{selected.email}</h3><p className={`text-xs mt-1 font-medium ${allowed?'text-brutal-green':'text-neutral-600'}`}>{allowed?'Email eligible':selected.status}</p></div></div>
        <div className="space-y-2"><h4 className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={16} aria-hidden="true"/> Permission evidence</h4><p className="text-sm text-neutral-600">{allowed?'This sample contact meets email eligibility rules.':selected.status==='Unsubscribed'?'This sample contact opted out and is excluded from email targeting.':'This sample contact is not confirmed and is excluded from the confirmed email audience.'}</p><dl><Field label="Acquisition" value={selected.source}/><Field label="Email eligibility" value={allowed?'Eligible':'Not eligible'}/></dl></div>
        <div className="space-y-2"><h4 className="flex items-center gap-2 text-sm font-semibold"><MapPin size={16} aria-hidden="true"/> Location evidence</h4><dl><Field label="Saved coordinate source" value={coordinateLabel(selected)}/><Field label="Saved coordinates" value={hasCoordinates(selected)?selected.latitude!.toFixed(3)+', '+selected.longitude!.toFixed(3):'Not recorded'}/><Field label="Verified home address" value="Not established"/><Field label="Raw network IP" value="Not included in this sample"/></dl></div>
        {selected.history && <div className="space-y-2">
          <h4 id="sample-history" tabIndex={-1} className="text-sm font-semibold scroll-mt-6">Sample broadcast history</h4>
          {selected.history.length ? <dl>{selected.history.map(event =>
            <Field key={event.name} label={event.date + ' · ' + event.name}
              value={event.clicked ? 'Opened and clicked' : event.opened ? 'Open recorded' : 'Sent only'} />
          )}</dl> : <p className="text-sm text-neutral-600">No sends in these three broadcasts.</p>}
        </div>}
        <p className="text-xs text-neutral-600">Illustrative data, not a real person's record. Eligibility is not a delivery guarantee.</p>
      </div>
    </div>
    <button type="button" onClick={onExplore} className="inline-flex gap-2 items-center text-sm font-semibold text-brutal-green underline">Explore the audience behind these profiles <ArrowRight size={16} aria-hidden="true"/></button>
  </section>
}
