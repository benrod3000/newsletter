import { useState } from 'react'
import { ArrowRight, ClipboardList, Download, MapPin, ShieldCheck } from 'lucide-react'
import { healthCohort } from './AudienceHealth'
import { type SampleContact } from './AudiencePassport'
import { selectLensAudience } from './AudienceLens'

type Goal = 'local' | 'opening' | 'regional'
type Snapshot = { ids: string[]; label: string; subject: string }
const goals: Record<Goal, { label: string; radius: number; subject: string }> = {
  local: { label: 'Neighborhood event', radius: 5, subject: 'Join us in the neighborhood this weekend' },
  opening: { label: 'Store opening', radius: 12, subject: 'Come celebrate our new store' },
  regional: { label: 'Regional announcement', radius: 25, subject: 'Something new is coming to your area' },
}

export function buildBlueprint(contacts: SampleContact[], goal: Goal, knownOnly = false) {
  const preset = goals[goal]
  const { inRange, eligible } = selectLensAudience(contacts, preset.radius, 'all')
  const known = (c: SampleContact) => c.coordinate_source === 'ip_estimate' || c.coordinate_source === 'browser_reported'
  const candidates = knownOnly ? eligible.filter(known) : eligible
  const total = contacts.length
  const eligibleTotal = healthCohort(contacts, 'eligible').length
  const missing = healthCohort(contacts, 'missing').length
  const unknown = healthCohort(contacts, 'unknown').length
  const mapped = total - missing
  return {
    preset, total, eligibleTotal, mapped, missing, unknown,
    known: mapped - unknown,
    unconfirmed: healthCohort(contacts, 'unconfirmed').length,
    unsubscribed: healthCohort(contacts, 'unsubscribed').length,
    inRange: inRange.length, eligibleInRange: eligible.length,
    candidates, excludedUnknown: eligible.length - candidates.length,
  }
}
export function blueprintText(report: ReturnType<typeof buildBlueprint>, knownOnly: boolean) {
  return [
    'VELOCE | AUDIENCE BLUEPRINT',
    'FICTIONAL SAMPLE WORKSPACE — NOT A CUSTOMER REPORT',
    '',
    'Goal: ' + report.preset.label,
    'Market: Los Angeles, CA (illustrative)',
    'Radius: ' + report.preset.radius + ' miles',
    'Location sources: ' + (knownOnly ? 'Recorded IP or visitor-shared source' : 'All mapped sources'),
    '',
    'AUDIENCE EVIDENCE',
    'Contacts: ' + report.total,
    'Email eligible: ' + report.eligibleTotal,
    'Usable coordinates: ' + report.mapped,
    'Mapped with unknown source: ' + report.unknown,
    'Missing coordinates: ' + report.missing,
    'Unconfirmed: ' + report.unconfirmed,
    'Unsubscribed: ' + report.unsubscribed,
    '',
    'CAMPAIGN OPPORTUNITY',
    'Geographic matches: ' + report.inRange,
    'Email eligible in radius: ' + report.eligibleInRange,
    'Final candidate audience: ' + report.candidates.length,
    '',
    'NEXT STEPS',
    'Review the candidate audience and test the announcement before sending.',
    'Review missing and unknown location evidence; use optional, disclosed location collection.',
    'Honor opt-outs and confirmation requirements. Do not infer consent from a location.',
    '',
    'Counts are calculated from fictional contacts. No delivery, sales or attendance forecast.',
    'Location sources are not verified addresses. No contact identifiers are exported.',
  ].join('\n')
}

export default function AudienceBlueprint({ contacts, onReview, onHealth, onLens }: {
  contacts: SampleContact[];
  onReview: (snapshot: Snapshot) => void;
  onHealth: (cohort: 'missing' | 'unknown' | 'unconfirmed' | 'unsubscribed') => void;
  onLens: () => void;
}) {
  const [goal, setGoal] = useState<Goal>('opening')
  const [knownOnly, setKnownOnly] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const report = buildBlueprint(contacts, goal, knownOnly)
  const count = report.candidates.length
  function downloadReport() {
    const blob = new Blob([blueprintText(report, knownOnly)], {type: 'text/plain;charset=utf-8'})
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'veloce-sample-audience-blueprint.txt'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setDownloaded(true)
  }
  const gaps = [
    {id: 'missing' as const, label: 'Missing coordinates', count: report.missing, detail: 'Review optional location collection on future capture forms.'},
    {id: 'unknown' as const, label: 'Unknown coordinate source', count: report.unknown, detail: 'Keep historical estimates unclassified until new evidence is available.'},
    {id: 'unconfirmed' as const, label: 'Unconfirmed contacts', count: report.unconfirmed, detail: 'Review confirmation status without assuming marketing permission.'},
    {id: 'unsubscribed' as const, label: 'Unsubscribed contacts', count: report.unsubscribed, detail: 'Keep these records excluded from marketing.'},
  ]
  return <section className="space-y-5" aria-label="Audience Blueprint">
    <header className="space-y-2">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brutal-green"><ClipboardList size={16} aria-hidden="true"/> Audience Blueprint</p>
      <h2 className="text-2xl sm:text-3xl font-heading tracking-tight">Turn audience evidence into a plan.</h2>
      <p className="text-sm text-neutral-600">Choose a goal. Veloce calculates a candidate audience and shows what information you should review before acting. This is a fictional report, not a forecast.</p>
    </header>
    <div className="border border-neutral-200 p-4 space-y-3">
      <label htmlFor="blueprint-goal" className="block text-sm font-semibold">What are you planning?</label>
      <select id="blueprint-goal" value={goal} onChange={e=>{setGoal(e.target.value as Goal);setDownloaded(false)}} className="w-full border border-neutral-300 bg-white p-3 text-sm">{Object.entries(goals).map(([key,g])=><option key={key} value={key}>{g.label} · {g.radius} miles</option>)}</select>
      <label className="flex gap-2 items-start text-sm"><input type="checkbox" checked={knownOnly} onChange={e=>{setKnownOnly(e.target.checked);setDownloaded(false)}} className="mt-1 accent-brutal-green"/> Only include locations with recorded IP or visitor-shared source</label>
      <p className="text-xs text-neutral-600">This excludes unknown-source mapped contacts. A known source does not guarantee geographic accuracy.</p>
    </div>
    <div className="border border-brutal-fg p-4 sm:p-5 space-y-4" aria-live="polite">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-brutal-green">Candidate audience</p><h3 className="text-2xl font-heading">{report.preset.label}</h3><p className="text-xs text-neutral-600 flex items-center gap-1"><MapPin size={13} aria-hidden="true"/> Los Angeles · {report.preset.radius} mi · fictional market</p></div><div><p className="text-4xl font-semibold tabular-nums text-brutal-green">{count}</p><p className="text-xs text-neutral-600">Eligible candidates</p></div></div>
      <div className="space-y-2">{[{label:'Contacts on file',n:report.total},{label:'Geographic matches',n:report.inRange},{label:'Email eligible in radius',n:report.eligibleInRange},{label:'Final candidate audience',n:count}].map((s,i)=><div key={s.label}><div className="flex justify-between text-xs mb-1"><span>{s.label}</span><span className="font-semibold tabular-nums">{s.n}</span></div><div className="h-2 bg-neutral-100"><div className={`h-2 ${i===3?'bg-brutal-green':'bg-neutral-400'}`} style={{width:(report.total?s.n/report.total*100:0)+'%'}}/></div></div>)}</div>
      {knownOnly && <p className="text-xs text-neutral-600">{report.excludedUnknown} otherwise eligible matches excluded by the location-source requirement.</p>}
      <p className="text-xs text-neutral-600 flex gap-2 items-start"><ShieldCheck size={16} className="shrink-0" aria-hidden="true"/> Permission and geography are evaluated separately. These candidates are not a delivery or attendance guarantee.</p>
      <div className="flex flex-wrap gap-2"><button type="button" disabled={!count} onClick={()=>onReview({ids:report.candidates.map(c=>c.id),label:'Blueprint · '+report.preset.label+' · '+report.preset.radius+' mi'+(knownOnly?' · known source':''),subject:report.preset.subject})} className="inline-flex items-center gap-2 bg-brutal-yellow border border-brutal-fg px-4 py-3 font-semibold text-sm disabled:opacity-50">Review this plan <ArrowRight size={16} aria-hidden="true"/></button><button type="button" onClick={onLens} className="border border-neutral-300 px-3 py-2 text-sm font-medium">Explore custom radius</button></div>
    </div>
    <div className="border border-neutral-200 p-4 space-y-3"><h3 className="font-semibold">Review your data gaps</h3><p className="text-xs text-neutral-600">These groups can overlap. Review the evidence rather than assigning a score or inventing information.</p>{gaps.map(g=><button type="button" key={g.id} onClick={()=>onHealth(g.id)} className="w-full text-left border-t border-neutral-200 py-3 flex items-center gap-3 focus-visible:outline-2"><div className="flex-1 min-w-0"><p className="text-sm font-medium">{g.label}</p><p className="text-xs text-neutral-600 mt-1">{g.detail}</p></div><span className="text-lg font-semibold tabular-nums">{g.count}</span><ArrowRight size={15} aria-hidden="true"/></button>)}</div>
    <div className="flex flex-wrap items-center justify-between gap-3 border border-neutral-200 p-4"><div><h3 className="font-semibold text-sm">Take the plan with you</h3><p className="text-xs text-neutral-600 mt-1">Download a text report of aggregate sample counts and next steps. No emails or contact identifiers.</p></div><button type="button" onClick={downloadReport} className="inline-flex gap-2 items-center border border-neutral-300 px-3 py-2 text-sm font-semibold"><Download size={16} aria-hidden="true"/> Download sample report</button>{downloaded&&<p role="status" className="text-xs text-neutral-600 w-full">Sample report prepared.</p>}</div>
  </section>
}
