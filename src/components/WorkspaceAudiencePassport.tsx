import { LOCATION_SOURCES } from '../lib/location-source'
import TrackingCoverage from './TrackingCoverage'
import { useState, useId } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { coverageMetric } from '../lib/analytics-metrics'
import { buildAudienceReport } from '../lib/audience-report'
import AudienceReport from './AudienceReport'
import AudienceMediaKit from './AudienceMediaKit'

type Overview = {
  total_subscribers?: number | null
  reachable_email_subscribers?: number | null
  tracking_permitted_email_subscribers?: number | null
  located_subscribers?: number | null
  period?: { days: number; start: string; end: string; truncated: boolean }
  [key: string]: unknown
}
type Props = {
  overview: Overview | null
  days: number
  workspaceId: string
  role: string
  refreshing: boolean
}

const count = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n.toLocaleString() : 'Not measured'

function Coverage({label,metric,hint,missingLabel}: {missingLabel: string; label: string; metric: ReturnType<typeof coverageMetric>; hint: string}) {
  return <div className="min-w-0 space-y-1">
    <p className="text-xs text-neutral-600">{label}</p>
    <p className="font-heading text-3xl leading-tight tabular-nums break-words text-brutal-green">{count(metric?.part)}</p>
    {metric?.percent != null && <>
      <progress className="w-full h-2 accent-brutal-green" max={metric.total} value={metric.part} aria-label={label}/>
      <p className="text-xs text-neutral-600">{metric.percent.toFixed(1)}% of contacts · {count(metric.missing)} {missingLabel}</p>
    </>}
    <p className="text-xs text-neutral-600">{hint}</p>
  </div>
}

export default function WorkspaceAudiencePassport({overview,days,workspaceId,role,refreshing}: Props) {
  const [reportsOpen,setReportsOpen] = useState(false)
  const panelId = useId()
  const total = overview?.total_subscribers
  const reach = coverageMetric(overview?.reachable_email_subscribers,total)
  const location = coverageMetric(overview?.located_subscribers,total)
  const canEdit = role === 'owner' || role === 'editor'
  let reportAvailable = false
  try { buildAudienceReport(overview,days); reportAvailable = true } catch { /* incomplete reporting window */ }
  return <section aria-label="Audience Passport" className="border border-neutral-200 bg-white min-w-0">
    <div className="border-l-4 border-brutal-yellow bg-brutal-fg text-white p-4 sm:p-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-brutal-yellow">Veloce / Audience Passport</p>
      <h3 className="font-heading uppercase text-3xl sm:text-4xl leading-tight mt-1">Your audience. On record.</h3>
      <p className="text-xs text-white/80 mt-1">Current workspace snapshot, separate from the reporting window.</p>
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 p-4 sm:p-5">
      <div className="col-span-2 sm:col-span-1 border-b border-neutral-200 pb-3 sm:border-b-0 sm:pb-0 min-w-0 space-y-1">
        <p className="text-xs text-neutral-600">Contacts on file</p>
        <p className="font-heading text-5xl leading-tight tabular-nums break-words">{count(total)}</p>
        <p className="text-xs text-neutral-600">Includes contacts who cannot receive marketing email.</p>
      </div>
      <Coverage label="Confirmed email-eligible" metric={reach} missingLabel="not eligible" hint="Confirmed, consented, not suppressed. Not a delivery guarantee."/>
      <Coverage label="Recorded coordinate pairs" metric={location} missingLabel="without a recorded pair" hint="Stored pairs, not verified addresses or coordinate accuracy."/>
    </div>
    <details className="mx-4 mb-4 sm:mx-5 text-sm">
      <summary className="cursor-pointer font-semibold py-2">Review contacts by location source</summary>
      <p className="text-xs text-neutral-600">These filters use contact records. They can’t tell you where someone opened an email. Invalid pairs count as recorded but won’t appear on the map.</p>
      <div className="grid sm:grid-cols-2 gap-x-4 mt-2">
        {LOCATION_SOURCES.filter(([source]) => source !== 'all').map(([source, label]) => (
          <Link key={source} className="py-3 font-medium text-brutal-green underline underline-offset-2"
            to={'/dashboard/subscribers?coordinate_source=' + source}>{label}</Link>
        ))}
      </div>
    </details>
    <TrackingCoverage eligible={reach?.part} permitted={overview?.tracking_permitted_email_subscribers} />
    <div className="flex flex-wrap gap-x-5 gap-y-2 px-4 pb-4 text-sm">
      <Link to="/dashboard/subscribers" className="font-medium text-brutal-green underline underline-offset-2">Manage contacts</Link>
      <Link to="/dashboard/subscribers?view=geography" className="font-medium text-brutal-green underline underline-offset-2">Explore markets</Link>
      {canEdit && <Link to="/dashboard/widgets" className="font-medium text-brutal-green underline underline-offset-2">Review capture forms</Link>}
    </div>
    <div className="border-t border-neutral-200">
      <button type="button" aria-expanded={reportsOpen} aria-controls={panelId} onClick={()=>setReportsOpen(v=>!v)} className="w-full min-h-12 flex items-center justify-between gap-3 text-left px-4 py-3 bg-neutral-50 hover:bg-brutal-yellow/10 focus-visible:outline-2">
        <span><span className="block font-semibold text-sm">Reports{canEdit ? ' & media kit' : ''}</span><span className="block text-xs text-neutral-600">Prepare a printable snapshot from the selected {days}-day window.</span></span>
        <ChevronDown size={18} className={reportsOpen?'rotate-180 shrink-0':'shrink-0'} aria-hidden="true"/>
      </button>
      <div id={panelId} hidden={!reportsOpen}>
        {reportsOpen && <div className="p-3 sm:p-4 space-y-3">
          {!reportAvailable ? <p role="status" className="text-sm text-neutral-600">Complete reporting evidence is unavailable. Refresh analytics before preparing a report.</p> : <>
            {refreshing ? <p role="status" className="text-sm text-neutral-600">Refreshing evidence. Printable reports will be available after the refresh.</p> : <AudienceReport overview={overview} days={days}/>}
            {canEdit && <AudienceMediaKit overview={overview} days={days} workspaceId={workspaceId} refreshing={refreshing}/>}
          </>}
        </div>}
      </div>
    </div>
  </section>
}
