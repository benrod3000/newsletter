import { useState } from 'react'
import { ArrowRight, MapPin, Target, ShieldCheck } from 'lucide-react'
import { milesBetween } from '../lib/geo-count'

type Contact = { history?: { clicked: boolean }[]; id: string; latitude: number | null; longitude: number | null; status: string; coordinate_source?: string | null }
type Snapshot = { ids: string[]; label: string; subject: string; message: string }
const CENTER = { lat: 34.0522, lng: -118.2437 }
export const PRESALE_RADIUS = 25
export const MAX_RADIUS = 30
const scenarios = [
  { label: 'LA presale', radius: PRESALE_RADIUS, subject: 'We added a second night in LA', message: 'You get first dibs. Use code SECONDLA at 10 a.m. Friday for tickets to our second Los Angeles show.', description: 'Who gets the presale code?' },
  { label: 'Neighborhood event', radius: 5, subject: 'Join us in the neighborhood this weekend', message: 'Bring a friend to our neighborhood block party this Saturday at noon.', description: 'Who’s nearby for the block party?' },
  { label: 'Store opening', radius: 12, subject: 'Come celebrate our new store', message: 'Our Los Angeles shop opens Saturday at 10 a.m. Come by for coffee and a first look.', description: 'Who can you invite to opening day?' },
]
const sources = [
  { value: 'all', label: 'All mapped locations' },
  { value: 'ip_estimate', label: 'IP-derived estimates' },
  { value: 'browser_reported', label: 'Visitor-shared coordinates' },
  { value: 'unknown', label: 'Unknown historical source' },
]

function distance(c: Contact) {
  return c.latitude === null || c.longitude === null ? null : milesBetween(CENTER.lat, CENTER.lng, c.latitude, c.longitude)
}

export function selectLensAudience(contacts: Contact[], radius: number, source: string) {
  const inRange = contacts.filter(c => { const d = distance(c); return d !== null && Number.isFinite(d) && d <= radius })
  const matching = inRange.filter(c => source === 'all' || (source === 'unknown' ? c.coordinate_source == null : c.coordinate_source === source))
  const eligible = matching.filter(c => c.status === 'Eligible')
  const clicked = eligible.filter(contact => contact.history?.some(send => send.clicked))
  return { inRange, matching, eligible, clicked }
}

export function Radar({ contacts, radius, selected, compact = false }: {
  contacts: Contact[]; radius: number; selected: Set<string>; compact?: boolean
}) {
  const scale = 4.25
  return <svg viewBox="0 0 300 300" role="img" aria-label="Schematic showing fictional contacts around a selected Los Angeles radius" className="w-full max-w-[390px] mx-auto block">
    {!compact && <rect width="300" height="300" fill="#f5f5f0"/>}
    {[5, 10, 15, 20, 25, 30].map(mi => <circle key={mi} cx="150" cy="150" r={mi*scale} fill="none" stroke={compact ? "#bebeb6" : "#d4d4ce"} strokeDasharray="2 4"/>)}
    <path d="M 150 12 V 288 M 12 150 H 288" stroke="#d4d4ce" strokeDasharray="3 4"/>
    <circle cx="150" cy="150" r={radius*scale} fill="#2f7f5f" fillOpacity=".12" stroke="#2b7657" strokeWidth={compact ? 2 : 1.5}/>
    {contacts.map(c => {
      const d = distance(c)
      if (d === null || !Number.isFinite(d) || c.latitude === null || c.longitude === null) return null
      const angle = Math.atan2(CENTER.lat-c.latitude, (c.longitude-CENTER.lng)*Math.cos(CENTER.lat*Math.PI/180))
      const active = selected.has(c.id)
      return <circle key={c.id} cx={150+Math.cos(angle)*d*scale} cy={150+Math.sin(angle)*d*scale}
        r={active ? (compact ? 3.6 : 2.6) : 1.8} fill={active ? '#2b7657' : '#93958f'}/>
    })}
    {compact ? <>
      <path d="M150 150c-3-5-12-14-12-22a12 12 0 1 1 24 0c0 8-9 17-12 22Z"
        fill="#f5e642" stroke="#0a0a0a" strokeWidth="2.5"/>
      <circle cx="150" cy="128" r="4.5" fill="#0a0a0a"/>
      <path d="M24 38l6-19 6 19-6-4Z" fill="#0a0a0a"/>
      <text x="30" y="54" textAnchor="middle" fontWeight="bold" fontSize="14">N</text>
    </> : <>
      <circle cx="150" cy="150" r="4" fill="#171717" stroke="#fff" strokeWidth="1.5"/>
      <text x="150" y="166" fontSize="9" fontWeight="600" textAnchor="middle" fill="#171717">Los Angeles</text>
      <text x="150" y="10" fontSize="9" textAnchor="middle" fill="#525252">N</text>
      <text x="150" y="294" fontSize="9" textAnchor="middle" fill="#525252">{MAX_RADIUS} mi reference ring</text>
    </>}
  </svg>
}

export default function AudienceLens({ contacts, onReview, initialRadius = PRESALE_RADIUS }: {
  contacts: Contact[]; onReview: (snapshot: Snapshot) => void; initialRadius?: number
}) {
  const [scenario, setScenario] = useState(0)
  const [radius, setRadius] = useState(
    Number.isInteger(initialRadius) && initialRadius >= 1 && initialRadius <= MAX_RADIUS ? initialRadius : PRESALE_RADIUS
  )
  const [source, setSource] = useState('all')
  const { inRange, matching, eligible, clicked } = selectLensAudience(contacts, radius, source)
  const [clickedOnly, setClickedOnly] = useState(false)
  const recipients = clickedOnly ? clicked : eligible
  const excluded = matching.length-eligible.length
  const missing = contacts.filter(c => distance(c) === null).length
  const stages = [
    { label: 'Contacts on file', count: contacts.length },
    { label: 'Within selected radius', count: inRange.length },
    { label: 'Matching location source', count: matching.length },
    { label: 'Email eligible', count: eligible.length },
    ...(clickedOnly ? [{ label: 'Also clicked an email', count: clicked.length }] : []),
  ]
  return <section className="space-y-5" aria-label="Audience Lens">
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brutal-green"><Target size={16} aria-hidden="true"/> Audience Lens</p>
      <h2 className="text-2xl sm:text-3xl font-heading tracking-tight">{scenarios[scenario].description}</h2>
      <p role="status" aria-atomic="true" className="text-sm text-neutral-600">
        <strong className="text-brutal-green">{recipients.length} selected</strong>{' · '}
        {clickedOnly && 'Only fans who clicked. '}
        <span>{eligible.length} of {contacts.length}</span> sample contacts qualify for email within {radius} {radius === 1 ? 'mile' : 'miles'} of downtown Los Angeles based on the selected location source.
      </p>
      {scenario === 0 && <div className="border-l-4 border-brutal-green bg-white px-3 pb-3">
        <label className="flex items-center gap-2 min-h-11 cursor-pointer text-sm font-semibold">
          <input type="checkbox" className="accent-brutal-green h-4 w-4 shrink-0" checked={clickedOnly}
            onChange={e => setClickedOnly(e.target.checked)} />
          Only fans who clicked
        </label>
        <p className="text-sm text-neutral-700">{clicked.length} of {eligible.length} eligible fans clicked at least one of the last three sample emails. Each fan counts once.</p>
      </div>}
    </div>
    <div className="grid sm:grid-cols-3 gap-2" aria-label="Sample campaign scenarios">
      {scenarios.map((item, i) => <button key={item.label} type="button" aria-pressed={scenario===i} onClick={() => { setScenario(i); setRadius(item.radius); setClickedOnly(false) }} className={`text-left border p-3 text-sm font-medium focus-visible:outline-2 ${scenario===i ? 'border-brutal-fg bg-brutal-yellow' : 'border-neutral-200 bg-white hover:bg-neutral-50'}`}>{item.label}<span className="block text-xs font-normal mt-1">{item.radius} mi preset</span></button>)}
    </div>
    <div className="grid lg:grid-cols-2 border border-neutral-200">
      <div className="bg-[#f5f5f0] p-3 sm:p-5 border-b lg:border-b-0 lg:border-r border-neutral-200">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold"><span className="flex items-center gap-1.5"><MapPin size={14} aria-hidden="true"/> Los Angeles, CA</span><span>Sample radius</span></div>
        <Radar contacts={contacts} radius={radius} selected={new Set(recipients.map(c => c.id))}/>
        <div className="flex flex-wrap gap-3 text-xs text-neutral-600"><span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brutal-green"/> Selected fans</span><span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-neutral-400"/> Other mapped contacts</span></div>
        <p className="text-xs text-neutral-600 mt-2">Schematic, not a street map. All locations are fictional. No map service is used here.</p>
      </div>
      <div className="p-4 sm:p-5 space-y-4">
        <label className="block text-sm font-medium" htmlFor="lens-radius">Radius <span className="float-right tabular-nums">{radius} {radius === 1 ? 'mile' : 'miles'}</span></label>
        <input id="lens-radius" aria-valuetext={radius+(radius===1 ? ' mile' : ' miles')} type="range" min="1" max={MAX_RADIUS} step="1" value={radius} onChange={e=>setRadius(Number(e.target.value))} className="w-full accent-brutal-green"/>
        <label htmlFor="lens-source" className="block text-sm font-medium">Saved location source</label>
        <select id="lens-source" value={source} onChange={e=>setSource(e.target.value)} className="w-full border border-neutral-300 px-3 py-2 text-sm bg-white">{sources.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</select>
        <div className="space-y-3" aria-label="Audience selection breakdown">
          {stages.map((s,i)=><div key={s.label}><div className="flex justify-between gap-2 text-xs mb-1"><span>{s.label}</span><span className="font-semibold tabular-nums">{s.count}</span></div><div className="h-2 bg-neutral-100"><div className={`h-2 ${i===stages.length-1?'bg-brutal-green':'bg-neutral-400'}`} style={{width:(contacts.length ? s.count/contacts.length*100 : 0)+'%'}}/></div></div>)}
        </div>
        <div className="border-t border-neutral-200 pt-3"><p className="text-xs text-neutral-600">{missing} contacts lack coordinates. {excluded} matching contacts are not email eligible. Source is not proof of a home address.</p></div>
      </div>
    </div>
    <div className="border border-neutral-200 bg-white p-4 flex flex-wrap items-center gap-4">
      <div className="flex-1 min-w-[180px]"><p className="flex items-center gap-1.5 text-xs text-neutral-600"><ShieldCheck size={14} aria-hidden="true"/> Permission-aware audience</p><p className="text-3xl font-semibold tabular-nums">{recipients.length} <span className="text-base font-medium">eligible contacts</span></p><p className="text-xs text-neutral-600">No delivery or attendance prediction.</p></div>
      <button type="button" disabled={!recipients.length} onClick={()=>onReview({ids:recipients.map(c=>c.id),label:scenarios[scenario].label+(clickedOnly?' · clicked':'')+' · '+radius+' mi · '+(sources.find(s=>s.value===source)?.label||source),subject:scenarios[scenario].subject,message:scenarios[scenario].message})} className="bg-brutal-yellow border border-brutal-fg px-4 py-3 text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 focus-visible:outline-2">Review this audience <ArrowRight size={16} aria-hidden="true"/></button>
    </div>
  </section>
}
