import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Users, MapPin, Mail, Share2, BarChart3, Target, Route, Ticket, Fingerprint, HeartPulse, ClipboardList } from 'lucide-react'
import GeoFilter from '../components/GeoFilter'
import AudienceLens from '../components/AudienceLens'
import AudienceBlueprint from '../components/AudienceBlueprint'
import AudiencePassport from '../components/AudiencePassport'
import AudienceHealth from '../components/AudienceHealth'
import NextStop from '../components/NextStop'
import TourPlanner, { tourContacts } from '../components/TourPlanner'
import CaptureFormView from '../components/CaptureFormView'
import { createDemoAudience } from '../lib/demoAudience'
import { pointInAnyRadius } from '../lib/geo-count'

const tabs = [
  { id: 'lens', label: 'Audience Lens', icon: Target },
  { id: 'blueprint', label: 'Audience Blueprint', icon: ClipboardList },
  { id: 'tour', label: 'Tour Planner', icon: Route },
  { id: 'next-stop', label: 'Next Stop', icon: Ticket },
  { id: 'passport', label: 'Audience Passport', icon: Fingerprint },
  { id: 'health', label: 'Audience Health', icon: HeartPulse },
  { id: 'audience', label: 'Audience', icon: Users },
  { id: 'location', label: 'Audience Atlas', icon: MapPin },
  { id: 'forms', label: 'Capture forms', icon: Share2 },
  { id: 'broadcast', label: 'Broadcast review', icon: Mail },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
]

const groups = [
  ['Find nearby fans', ['lens', 'location', 'tour', 'next-stop']],
  ['Know your audience', ['audience', 'health', 'passport']],
  ['Collect signups', ['forms']],
  ['Plan and measure', ['blueprint', 'broadcast', 'analytics']],
].map(([title, ids]) => ({ title, items: ids.map(id => tabs.find(item => item.id === id)) }))

// All records and results are synthetic; no API credentials, writes or sends.
const { contacts, eligible, broadcasts, clickers, repeat } = createDemoAudience()
const mapped = contacts.filter(c => c.latitude !== null)
const initialArea = [{ lat: 34.0522, lng: -118.2437, radius: 10, city: 'Los Angeles', state: 'CA' }]
const match = (areas) => areas.length ? mapped.filter(c => pointInAnyRadius(c.latitude, c.longitude, areas)) : contacts
const presaleSubject = 'A second night in Los Angeles'
const locatedClickers = clickers.filter(c => c.latitude !== null && c.longitude !== null)
const fmt = n => n.toLocaleString('en-US')
const pct = (a, b) => b > 0 ? (100 * a / b).toFixed(1) + '%' : 'Not measured'

function Metric({ label, value, hint }) {
  return <div className="border border-neutral-200 bg-white p-4 min-w-0">
    <p className="text-xs text-neutral-600">{label}</p>
    <p className="text-2xl font-semibold tabular-nums mt-1">{value}</p>
    {hint && <p className="text-xs text-neutral-600 mt-1">{hint}</p>}
  </div>
}

function ContactTable({ rows, onInspect }) {
  return <div className="overflow-x-auto border border-neutral-200">
    <table className="w-full text-left text-sm">
      <thead className="bg-neutral-50"><tr>{['Contact', 'Permission', 'Source'].map(h => <th key={h} scope="col" className="p-3 font-medium whitespace-nowrap">{h}</th>)}</tr></thead>
      <tbody>{rows.slice(0, 8).map(c => <tr key={c.id} className="border-t border-neutral-200">
        <td className="p-3">{onInspect ? <button type="button" onClick={()=>onInspect(c.id)} className="text-left underline underline-offset-2 focus-visible:outline-2">{c.email}</button> : c.email}</td><td className={`p-3 ${c.status === 'Eligible' ? 'text-brutal-green' : 'text-neutral-600'}`}>{c.status}</td><td className="p-3">{c.source}</td>
      </tr>)}</tbody>
    </table>
    <p className="text-xs text-neutral-600 p-3 border-t border-neutral-200">Showing {Math.min(rows.length, 8)} of {fmt(rows.length)} sample contacts.</p>
  </div>
}

export default function DemoPage() {
  useEffect(() => { document.title = 'Interactive Demo | Veloce' }, [])
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  const [tab, setTab] = useState(() => params.get('section') === 'next-stop' ? 'next-stop' : 'lens')
  // Move focus once React has mounted the destination, before the next key press.
  const dropFocus = useRef(null)
  useLayoutEffect(() => {
    const target = dropFocus.current
    dropFocus.current = null
    if (target) document.getElementById(target)?.focus()
  }, [tab])
  const [passportId, setPassportId] = useState('sample-2')
  const [healthCohort, setHealthCohort] = useState('all')
  function chooseSection(id) { if (id === 'health') setHealthCohort('all'); setTab(id) }
  const inspectContact = id => { setPassportId(id); setTab('passport') }
  const [eligibleOnly, setEligibleOnly] = useState(false)
  const [applied, setApplied] = useState(initialArea)
  const [preview, setPreview] = useState(initialArea)
  const [headline, setHeadline] = useState('Stay in the loop')
  const [color, setColor] = useState('#f5e642')
  const [size, setSize] = useState('medium')
  const [mobile, setMobile] = useState(false)
  const [subject, setSubject] = useState('See you this weekend')
  const [clickRadius, setClickRadius] = useState(10)
  const [audienceMode, setAudienceMode] = useState('all')
  const [lensSnapshot, setLensSnapshot] = useState(null)
  const [blueprintSnapshot, setBlueprintSnapshot] = useState(null)
  const [look, setLook] = useState({ dark: false, mode: 'match', color: '#b73931' })
  const [placement, setPlacement] = useState('')
  const [plan, setPlan] = useState({ first: 0, picks: [0], consent: false })
  const [drop, setDrop] = useState(null)
  const [tourSnapshot, setTourSnapshot] = useState(null)
  const [reviewedSubject, setReviewedSubject] = useState(null)
  const [reviewed, setReviewed] = useState(false)
  const [simulated, setSimulated] = useState(false)
  const selected = match(applied)
  const previewMatches = match(preview)
  const clickArea = [{ ...initialArea[0], radius: clickRadius }]
  const nearby = locatedClickers.filter(c => pointInAnyRadius(c.latitude, c.longitude, clickArea))
  const clickAudience = nearby.filter(c => c.status === 'Eligible')
  const clickLabel = `Within ${clickRadius} mi of downtown LA · clicked an email`
  const recipients = audienceMode === 'clicks' ? clickAudience.length : audienceMode === 'drop' ? (drop?.count ?? 0) : (audienceMode === 'blueprint' ? contacts.filter(c => blueprintSnapshot?.ids.includes(c.id)) : audienceMode === 'tour' ? tourContacts.filter(c => tourSnapshot?.ids.includes(c.id)) : audienceMode === 'lens' ? contacts.filter(c => lensSnapshot?.ids.includes(c.id)) : audienceMode === 'local' ? (applied.length ? selected : []) : contacts).filter(c => c.status === 'Eligible').length
  const testValid = reviewedSubject === subject && subject.trim().length > 0
  const sum = key => broadcasts.reduce((n, c) => n + c[key], 0)

  return <div className="space-y-5 sm:space-y-8">
    <header className="space-y-2 max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-widest text-brutal-green">Veloce / Interactive demo</p>
      <h1 className="text-4xl sm:text-5xl font-heading tracking-tight leading-none">Find your people. <span className="text-brutal-green">Make your next move.</span></h1>
      <p className="text-sm sm:text-base text-neutral-600">
        {tab === 'next-stop'
          ? 'You’re selling the Westbound tour tee. Preview a local drop alert on the product page and compare where fans want to pick up their shirts.'
          : tab === 'broadcast' && audienceMode === 'drop'
            ? 'Check how many fans you can email about the Westbound tour tee. A fan who chose two cities still counts once.'
            : 'You added a second night in LA. Start with 200 fictional contacts. Offer the presale to everyone eligible nearby or just the fans who clicked an earlier email.'}
      </p>
      <p className="text-xs text-neutral-600">Sample data only. No account required, no contacts saved, no emails sent. Tour Planner and Next Stop each use separate fictional audiences. Audience Atlas may use external map and place-search services.</p>
    </header>
    <section className="border border-neutral-200 bg-white" aria-label="Interactive sample workspace">
      <div className="border-b border-neutral-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Sample workspace</h2><span className="text-xs text-neutral-600">Illustrative data</span></div>
      <div className="flex flex-col lg:flex-row min-w-0">
        <div className="lg:hidden px-3 py-2 border-b border-neutral-200">
          <label htmlFor="demo-section" className="block text-xs font-medium text-neutral-600 mb-1">Explore the sample workspace</label>
          <select id="demo-section" value={tab} onChange={e=>chooseSection(e.target.value)} className="w-full min-h-11 border border-neutral-300 px-3 py-2 bg-white text-base font-medium focus-visible:outline-2">
            {groups.map(group => <optgroup key={group.title} label={group.title}>
              {group.items.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
            </optgroup>)}
          </select>
        </div>
        <nav aria-label="Demo sections" className="hidden lg:flex lg:w-52 shrink-0 lg:flex-col border-r border-neutral-200 p-2 gap-1">
          {groups.map(group => <div key={group.title} role="group" aria-label={group.title} className="flex flex-col gap-1">
            <p className="px-3 pt-3 pb-1 text-xs font-semibold text-brutal-green">{group.title}</p>
            {group.items.map(item => <button key={item.id} type="button" aria-pressed={tab === item.id} onClick={() => chooseSection(item.id)} className={`flex items-center gap-2 shrink-0 text-sm font-medium px-3 py-2 text-left focus-visible:outline-2 ${tab === item.id ? 'bg-brutal-yellow text-brutal-fg' : 'text-neutral-600 hover:bg-neutral-50'}`}><item.icon size={16} aria-hidden="true"/>{item.label}</button>)}
          </div>)}
        </nav>
        <div className="flex-1 min-w-0 p-4 sm:p-6 space-y-5">
          {tab === 'blueprint' && <AudienceBlueprint contacts={contacts} onReview={snapshot => { setBlueprintSnapshot(snapshot); setSubject(snapshot.subject); setAudienceMode('blueprint'); setReviewedSubject(null); setReviewed(false); setSimulated(false); setTab('broadcast') }} onHealth={cohort => { setHealthCohort(cohort); setTab('health') }} onLens={()=>setTab('lens')}/>}
          {tab === 'lens' && <AudienceLens contacts={contacts} initialRadius={Number(params.get('radius'))} onReview={snapshot => { setLensSnapshot(snapshot); setSubject(snapshot.subject); setAudienceMode('lens'); setReviewedSubject(null); setReviewed(false); setSimulated(false); setTab('broadcast'); requestAnimationFrame(() => document.getElementById('sample-review')?.focus()) }}/>}
          {tab === 'next-stop' && <NextStop look={look} saveLook={setLook} placement={placement} onPlace={setPlacement} plan={plan} onChange={next => {
            setPlan(next)
            setDrop(null)
            if (audienceMode === 'drop') {
              setSubject('')
              setReviewedSubject(null)
              setReviewed(false)
              setSimulated(false)
            }
          }} onReview={draft => {
            setDrop(draft)
            setSubject(draft.subject)
            setAudienceMode('drop')
            setReviewedSubject(null)
            setReviewed(false)
            setSimulated(false)
            dropFocus.current = 'sample-review'
            setTab('broadcast')
          }}/>}
          {tab === 'tour' && <TourPlanner onReview={snapshot => { setTourSnapshot(snapshot); setSubject(snapshot.subject); setAudienceMode('tour'); setReviewedSubject(null); setReviewed(false); setSimulated(false); setTab('broadcast') }}/>}
          {tab === 'passport' && <AudiencePassport contacts={contacts} selectedId={passportId} onSelect={setPassportId} onExplore={()=>setTab('lens')}/>}
          {tab === 'health' && <AudienceHealth contacts={contacts} initialCohort={healthCohort} onInspect={inspectContact} onExplore={()=>setTab('lens')}/>}
          {tab === 'audience' && <>
            <h2 className="text-xl font-semibold">Contact directory</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <Metric label="Contacts on file" value={fmt(contacts.length)}/>
              <Metric label="Email-eligible" value={fmt(eligible.length)} hint={pct(eligible.length, contacts.length) + ' of contacts'}/>
              <Metric label="Location coverage" value={fmt(mapped.length)} hint={pct(mapped.length, contacts.length) + ' have coordinates'}/>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={eligibleOnly} onChange={e => setEligibleOnly(e.target.checked)} className="accent-brutal-green"/> Email-eligible only</label>
            <ContactTable rows={eligibleOnly ? eligible : contacts} onInspect={inspectContact}/>
            <p className="text-xs text-neutral-600">Eligibility reflects permission and confirmation, not guaranteed delivery.</p>
            <button onClick={() => setTab('location')} className="text-sm font-semibold text-brutal-green underline">Next: explore local targeting</button>
          </>}
          {tab === 'location' && <>
            <h2 className="text-xl font-semibold">Build a local audience</h2>
            <p className="text-sm text-neutral-600">Move or resize the Los Angeles radius, then apply it. Overlapping areas count a contact once. Locations in this example are fictional.</p>
            <GeoFilter atlas defaultOpen initialLocations={applied} active={applied.length > 0} subscribers={contacts} total={contacts.length} coverage={{ located: mapped.length, total: contacts.length }} inRange={preview.length ? previewMatches.length : null} emailEligibleInRange={preview.length ? previewMatches.filter(c => c.status === 'Eligible').length : null} onPreview={({ locations }) => setPreview(locations)} onChange={({ locations }) => { setApplied(locations); setReviewed(false); setSimulated(false) }} onClear={() => { setApplied([]); setReviewed(false); setSimulated(false) }}/>
            <div className="grid sm:grid-cols-2 gap-3"><Metric label="Applied selection" value={fmt(selected.length)}/><Metric label="Email-eligible in selection" value={fmt(selected.filter(c => c.status === 'Eligible').length)}/></div>
            <ContactTable rows={selected} onInspect={inspectContact}/>
            <button disabled={!applied.length} onClick={() => { setAudienceMode('local'); setReviewed(false); setSimulated(false); setTab('broadcast') }} className="text-sm font-semibold text-brutal-green underline">Review a broadcast to this selection</button>
          </>}
          {tab === 'forms' && <>
            <h2 className="text-xl font-semibold">Customize a capture form</h2>
            <p className="text-sm text-neutral-600">Preview the same form renderer used by published forms. This preview cannot submit.</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <label className="text-sm space-y-1">Headline<input className="block w-full border border-neutral-300 px-3 py-2" value={headline} onChange={e => setHeadline(e.target.value)}/></label>
              <label className="text-sm space-y-1">Accent color<input type="color" className="block h-10 w-full border border-neutral-300" value={color} onChange={e => setColor(e.target.value)}/></label>
              <label className="text-sm space-y-1">Layout<select className="block w-full border border-neutral-300 px-3 py-2" value={size} onChange={e => setSize(e.target.value)}>{['medium','small','slim','large'].map(v => <option key={v}>{v}</option>)}</select></label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={mobile} onChange={e => setMobile(e.target.checked)}/> Mobile width</label>
            </div>
            <div className="mx-auto w-full" style={{ maxWidth: mobile ? 375 : 720 }} inert={true}><CaptureFormView preview widget={{ type: 'newsletter', headline, description: 'Get news and updates from our team.', size, fields: { email: { required: true } }, collect_location: false, button_text: 'Subscribe', styles: { primary_color: color, button_text_color: '#171717' } }}/></div>
          </>}
          {tab === 'broadcast' && <>
            <h2 id="sample-review" tabIndex={-1} className="text-xl font-semibold scroll-mt-24">Review before sending</h2>
            {audienceMode === 'drop' && (
              <section aria-label="Local drop audience" className="border-l-4 border-brutal-green bg-neutral-50 px-4 pt-3 text-sm">
                {drop && <>
                  <h3 className="font-bold">{drop.label}</h3>
                  <p className="mt-1">{drop.explanation}</p>
                  <p className="mt-1 text-neutral-600">Each fictional fan counts once. A city choice shows interest and doesn’t predict attendance.</p>
                </>}
                <button type="button" className="min-h-11 font-semibold text-brutal-green underline" onClick={() => {
                  dropFocus.current = 'compare-stops'
                  setTab('next-stop')
                }}>Back to city comparison</button>
              </section>
            )}
            <p className="text-sm text-neutral-600">This simulation uses local sample counts. It never contacts an email provider.</p>
            <label className="block text-sm space-y-1">Subject<input className="block w-full border border-neutral-300 px-3 py-2" value={subject} onChange={e => { setSubject(e.target.value); setReviewedSubject(null); setReviewed(false); setSimulated(false) }}/></label>
            <label className="block text-sm space-y-1">Audience<select className="block w-full border border-neutral-300 px-3 py-2" value={audienceMode} onChange={e => { if (e.target.value === 'clicks') setSubject(presaleSubject); else if (e.target.value === 'drop') setSubject(drop?.subject ?? ''); else if (e.target.value === 'lens') setSubject(lensSnapshot?.subject ?? ''); else if (audienceMode === 'clicks' || audienceMode === 'drop' || audienceMode === 'lens') setSubject(''); setAudienceMode(e.target.value); setReviewedSubject(null); setReviewed(false); setSimulated(false) }}><option value="all">All confirmed email-eligible contacts</option><option value="local" disabled={!applied.length}>Applied geographic selection</option><option value="clicks">{clickLabel}</option>{lensSnapshot && <option value="lens">{lensSnapshot.label}</option>}{blueprintSnapshot && <option value="blueprint">{blueprintSnapshot.label}</option>}{(drop || audienceMode === 'drop') && <option value="drop" disabled={!drop}>{drop?.label ?? 'Choose stops again in Next Stop'}</option>}{tourSnapshot && <option value="tour">{tourSnapshot.label}</option>}</select></label>
            <Metric label="Eligible sample recipients" value={fmt(recipients)}/>
            <div className="border border-neutral-200 p-4 space-y-3"><p className="text-sm font-medium">Subject: {subject || 'Not set'}</p><p className="text-sm text-neutral-600">{audienceMode === 'clicks' ? 'We added a second LA show. Your presale opens Friday at 10 AM Pacific.' : audienceMode === 'drop' ? (drop ? 'Join us for a Westbound tee pop-up in your chosen city.' : 'Return to Next Stop to review your changes.') : audienceMode === 'lens' ? lensSnapshot?.message : 'Join us this weekend for our community event.'}</p><button type="button" disabled={!subject.trim() || (audienceMode === 'drop' && !drop)} onClick={() => { setReviewedSubject(subject); setReviewed(false); setSimulated(false) }} className="border border-neutral-300 px-3 py-2 text-sm font-medium disabled:opacity-50">Simulate test email</button>{testValid && <p role="status" className="text-sm text-brutal-green">Sample test complete. No email was sent.</p>}</div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={!testValid} checked={reviewed} onChange={e => { setReviewed(e.target.checked); setSimulated(false) }}/> I reviewed the sample test and recipients.</label>
            <button disabled={!testValid || !reviewed || recipients === 0 || simulated} onClick={() => setSimulated(true)} className="bg-brutal-yellow border border-brutal-fg px-4 py-2 text-sm font-semibold disabled:opacity-50">Simulate broadcast</button>
            {simulated && <p role="status" className="text-sm text-brutal-green">Simulation complete for {fmt(recipients)} sample recipients. No messages sent.</p>}
          </>}
          {tab === 'analytics' && <>
            <h2 className="text-xl font-semibold">Recorded engagement</h2>
            <p className="text-sm text-neutral-600">Three fictional LA broadcasts. Each fan counts once per email for opens and clicks. Your simulated send stays separate.</p>
            <div className="grid sm:grid-cols-3 gap-3"><Metric label="Reported sends" value={fmt(sum('sent'))}/><Metric label="Recorded open rate" value={pct(sum('opens'), sum('sent'))}/><Metric label="Recorded click rate" value={pct(sum('clicks'), sum('sent'))}/></div>
            <section className="border border-neutral-200 bg-white p-4 space-y-2">
              <h3 className="font-semibold">{sum('clicks')} clicks from {clickers.length} different fans</h3>
              <p className="text-sm text-neutral-600">{repeat.length} fans clicked more than one email. A fan who clicked the tour announcement and the presale email counts once in your audience.</p>
              {repeat.length > 0 && <button type="button" className="text-sm font-semibold text-brutal-green underline" onClick={() => {
                inspectContact(repeat[0].id)
                requestAnimationFrame(() => document.getElementById('sample-history')?.focus())
              }}>See one fan’s click history</button>}
            </section>
            <section className="space-y-3 border border-neutral-200 bg-white p-4">
              <h3 className="font-semibold">Who’s close enough for a second LA show?</h3>
              <p className="text-sm text-neutral-600">Compare saved locations for the {clickers.length} fans who clicked. Some locations are estimates. This example leaves your Atlas selection alone.</p>
              <fieldset className="flex gap-2">
                <legend className="text-sm font-medium mb-2">Distance from downtown LA</legend>
                {[10, 25].map(miles => <label key={miles} className="inline-flex min-h-11 items-center gap-2 border border-neutral-300 px-3 text-sm cursor-pointer">
                  <input type="radio" name="click-radius" checked={clickRadius === miles} onChange={() => {
                    setClickRadius(miles)
                    if (audienceMode === 'clicks') {
                      setReviewedSubject(null)
                      setReviewed(false)
                      setSimulated(false)
                    }
                  }} />{miles} miles
                </label>)}
              </fieldset>
              <p aria-live="polite" className="text-sm tabular-nums">{nearby.length} inside · {locatedClickers.length - nearby.length} outside · {clickers.length - locatedClickers.length} without a location</p>
              <button type="button" disabled={!clickAudience.length} className="bg-brutal-yellow border border-brutal-fg px-4 py-2 text-sm font-semibold disabled:opacity-50" onClick={() => {
                setAudienceMode('clicks')
                setSubject(presaleSubject)
                setReviewedSubject(null)
                setReviewed(false)
                setSimulated(false)
                setTab('broadcast')
                requestAnimationFrame(() => document.getElementById('sample-review')?.focus())
              }}>Review presale for {clickAudience.length} eligible fans</button>
            </section>
            <div className="space-y-4">{broadcasts.map(c => <div key={c.name} className="border border-neutral-200 p-4 space-y-2"><h3 className="font-medium">{c.date} · {c.name}</h3><p className="text-xs text-neutral-600">{c.sent} sent · {c.opens} opens · {c.clicks} clicks</p><progress className="w-full accent-brutal-green" max={c.sent} value={c.opens} aria-label={c.name + ' open rate'}/><p className="text-xs text-neutral-600">{pct(c.opens,c.sent)} opens · {pct(c.clicks,c.sent)} clicks</p></div>)}</div>
            <p className="text-xs text-neutral-600">Recorded engagement is not proof of human attention. Automated opens and clicks can influence these metrics.</p>
          </>}
        </div>
      </div>
    </section>
    <a href="/audience-discovery.html" className="inline-flex items-center gap-2 text-sm font-semibold text-brutal-green underline underline-offset-4">Analyze your own CSV privately (no upload)</a>
    <section className="border border-neutral-200 bg-white p-6 sm:p-8 space-y-3"><h2 className="text-2xl font-heading uppercase">Stop renting your audience.</h2><p className="text-sm text-neutral-600">The sample contacts stay here. Follow the quickstart to build a local list with your own contacts and save your first draft.</p><div className="flex flex-wrap gap-3"><Link to="/signup" className="bg-brutal-yellow border border-brutal-fg px-4 py-2 font-semibold text-sm">Create Free Account</Link><Link to="/docs/quickstart" className="border border-neutral-300 px-4 py-2 text-sm">Read the quickstart</Link></div></section>
  </div>
}
