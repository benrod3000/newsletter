import { useState } from 'react'
import { ArrowRight, MapPin, Route, Users } from 'lucide-react'
import { milesBetween } from '../lib/geo-count'

const markets = [
  { id: 'la', name: 'Los Angeles', lat: 34.0522, lng: -118.2437 },
  { id: 'oc', name: 'Anaheim', lat: 33.8366, lng: -117.9143 },
  { id: 'sd', name: 'San Diego', lat: 32.7157, lng: -117.1611 },
  { id: 'phx', name: 'Phoenix', lat: 33.4484, lng: -112.0740 },
  { id: 'lv', name: 'Las Vegas', lat: 36.1699, lng: -115.1398 },
]
export const tourContacts = Array.from({length: 600}, (_, i) => {
  const city = markets[i % markets.length]
  const index = Math.floor(i / markets.length)
  const angle = index * 2.39996
  const spread = .035 + (index % 24) * .018
  return { id: 'tour-'+i, latitude: (index + i % markets.length) % 15 === 0 ? null : city.lat + Math.sin(angle)*spread, longitude: (index + i % markets.length) % 15 === 0 ? null : city.lng + Math.cos(angle)*spread, status: (index + i % markets.length) % 10 === 0 ? 'Unconfirmed' : (index + i % markets.length) % 10 === 1 ? 'Unsubscribed' : 'Eligible' }
})
type Contact = typeof tourContacts[number]
type Stop = typeof markets[number]
export function planTour(contacts: Contact[], stops: Stop[], radius: number) {
  const memberships = new Map<string, number>()
  const results = stops.map(stop => {
    const local = contacts.filter(c => c.latitude !== null && c.longitude !== null && milesBetween(stop.lat, stop.lng, c.latitude, c.longitude) <= radius)
    const eligible = local.filter(c=>c.status==='Eligible')
    for (const c of eligible) memberships.set(c.id, (memberships.get(c.id) ?? 0)+1)
    return { ...stop, local: local.length, eligible: eligible.length }
  })
  return { results, uniqueIds: [...memberships.keys()], overlaps: [...memberships.values()].filter(n=>n>1).length, repeated: [...memberships.values()].reduce((sum,n)=>sum+n-1,0) }
}

const project = (lat: number, lng: number) => ({x: 25+(lng+119)*45, y: 25+(37-lat)*55})
type Snapshot = { ids: string[]; label: string; subject: string }
export default function TourPlanner({onReview}: {onReview: (snapshot: Snapshot)=>void}) {
  const [selected, setSelected] = useState(['la','oc','sd'])
  const [radius, setRadius] = useState(40)
  const stops = markets.filter(m=>selected.includes(m.id))
  const {results, uniqueIds, overlaps, repeated} = planTour(tourContacts, stops, radius)
  const totalEligible = tourContacts.filter(c=>c.status==='Eligible').length
  const max = Math.max(1,...results.map(s=>s.eligible))
  return <section aria-label="Tour Planner" className="space-y-5">
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brutal-green"><Route size={16} aria-hidden="true"/> Tour Planner</p>
      <h2 className="text-2xl sm:text-3xl font-heading">One tour. Different audiences.</h2>
      <p className="text-sm text-neutral-600">Plan a fictional Southwest tour using a separate set of 600 sample contacts. Compare local markets before reviewing one deduplicated email audience.</p>
    </div>
    <fieldset className="border border-neutral-200 p-3 space-y-2">
      <legend className="text-sm font-semibold px-1">Choose tour stops</legend>
      <div className="flex flex-wrap gap-2">{markets.map(m=><button type="button" key={m.id} aria-pressed={selected.includes(m.id)} onClick={()=>setSelected(prev=>prev.includes(m.id)?prev.filter(id=>id!==m.id):[...prev,m.id])} className={`text-sm px-3 py-2 border focus-visible:outline-2 ${selected.includes(m.id)?'bg-brutal-yellow border-brutal-fg':'bg-white border-neutral-200'}`}>{m.name}</button>)}</div>
      <label htmlFor="tour-radius" className="block text-sm font-medium mt-3">Radius around each stop <span className="float-right tabular-nums">{radius} miles</span></label>
      <input id="tour-radius" type="range" min="10" max="75" step="5" value={radius} aria-valuetext={radius+' miles'} onChange={e=>setRadius(Number(e.target.value))} className="w-full accent-brutal-green"/>
    </fieldset>
    <div className="grid lg:grid-cols-2 border border-neutral-200">
      <div className="bg-[#f5f5f0] p-3 sm:p-4 border-b lg:border-b-0 lg:border-r border-neutral-200">
        <svg viewBox="0 0 380 300" role="img" aria-label="Schematic of fictional Southwest tour markets" className="w-full block">
          <rect width="380" height="300" fill="#f5f5f0"/>
          {Array.from({length:8},(_,i)=><path key={'v'+i} d={`M ${25+i*45} 10 V 280`} stroke="#d4d4ce" strokeDasharray="2 5"/>)}
          {Array.from({length:5},(_,i)=><path key={'h'+i} d={`M 10 ${25+i*55} H 370`} stroke="#d4d4ce" strokeDasharray="2 5"/>)}
          {stops.length>1 && <polyline points={stops.map(s=>{const p=project(s.lat,s.lng);return p.x+','+p.y}).join(' ')} fill="none" stroke="#2f7f5f" strokeDasharray="4 4"/>}
          {stops.map(s=>{const p=project(s.lat,s.lng);return <circle key={s.id} cx={p.x} cy={p.y} r={radius*.85} fill="#2f7f5f" fillOpacity=".10" stroke="#2f7f5f" strokeWidth="1"/>})}
          {markets.map(s=>{const p=project(s.lat,s.lng),on=selected.includes(s.id);return <g key={s.id}><circle cx={p.x} cy={p.y} r={on?5:3} fill={on?'#2f7f5f':'#999'} stroke="white" strokeWidth="1.5"/><text x={p.x+7} y={p.y+(s.id==='oc'?17:-9)} fontSize="10" fontWeight={on?'600':'400'} textAnchor="start" fill="#171717">{s.name}</text></g>})}
        </svg>
        <p className="text-xs text-neutral-600">Illustrative market diagram, not navigation or a street map. Radius calculations use geographic distances, not drawing scale. No map API.</p>
      </div>
      <div className="p-4 space-y-4">
        <h3 className="text-sm font-semibold">Email-eligible contacts by stop</h3>
        {results.length===0 && <p className="text-sm text-neutral-600">Choose at least one stop.</p>}
        {results.map(s=><div key={s.id}><div className="flex items-center justify-between gap-2 text-sm"><span className="flex items-center gap-1"><MapPin size={13} aria-hidden="true"/>{s.name}</span><span className="font-semibold tabular-nums">{s.eligible}</span></div><div className="h-2 bg-neutral-100 mt-1"><div className="h-2 bg-brutal-green" style={{width:(100*s.eligible/max)+'%'}}/></div><p className="text-xs text-neutral-600 mt-1">{s.local} geographically matched</p></div>)}
      </div>
    </div>
    <div className="grid sm:grid-cols-3 gap-2" aria-live="polite">
      {[{label:'Unique eligible contacts',value:uniqueIds.length},{label:'Contacts near multiple stops',value:overlaps},{label:'Repeated matches avoided',value:repeated}].map(m=><div key={m.label} className="border border-neutral-200 bg-white p-3"><p className="text-xs text-neutral-600">{m.label}</p><p className="text-3xl font-semibold tabular-nums mt-1">{m.value}</p></div>)}
    </div>
    <div className="border border-neutral-200 p-4 flex flex-wrap items-center gap-3"><div className="flex-1 min-w-[180px]"><p className="flex gap-2 items-center text-sm font-medium"><Users size={15} aria-hidden="true"/> {uniqueIds.length} of {totalEligible} email-eligible sample contacts</p><p className="text-xs text-neutral-600 mt-1">Counts are not ticket demand or an attendance forecast. Overlap is deduplicated for a combined announcement.</p></div><button disabled={!uniqueIds.length} type="button" onClick={()=>onReview({ids:uniqueIds,label:stops.length+'-stop sample tour · '+radius+' mi',subject:'We are coming to your area'})} className="bg-brutal-yellow border border-brutal-fg px-4 py-3 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 focus-visible:outline-2">Review tour announcement <ArrowRight size={16} aria-hidden="true"/></button></div>
  </section>
}
