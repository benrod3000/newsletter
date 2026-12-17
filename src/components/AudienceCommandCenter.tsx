import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, ShieldCheck, Users, Target, FileText, Globe } from 'lucide-react'
import { coverageMetric } from '../lib/analytics-metrics'
import { NOT_MEASURED } from '../lib/format'

type Stats = { total_subscribers?: number | null; reachable_email_subscribers?: number | null; located_subscribers?: number | null }
type Provider = { configured?: boolean; key_valid?: boolean; platform_key?: boolean }
function validCount(n: unknown): n is number { return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 }
export function commandCenterEvidence(stats: Stats | null) {
  const total = validCount(stats?.total_subscribers) ? stats.total_subscribers : null
  const reach = coverageMetric(stats?.reachable_email_subscribers, total)
  const location = coverageMetric(stats?.located_subscribers, total)
  return { total, reach, location }
}
const number = (n: number | null) => n === null ? NOT_MEASURED : n.toLocaleString()

export default function AudienceCommandCenter({stats, provider, role}: {stats:Stats|null;provider:Provider|null;role:string|null}) {
  const {total,reach,location} = commandCenterEvidence(stats)
  const canEdit = role === 'owner' || role === 'editor'
  const providerBlocked = provider?.configured === false || provider?.key_valid === false
  const providerKnown = provider?.configured === true && provider?.key_valid === true
  const actions = [
    ...(canEdit?[{ icon: Globe, title: 'Collect audience evidence', detail: 'Create opt-in collection forms and review the evidence they capture.', to:'/dashboard/widgets', label:'Open capture forms' }]:[]),
    { icon: Target, title: 'Plan a local audience', detail: 'Apply geographic areas, compare markets and plan a tour or local campaign.', to:'/dashboard/subscribers?view=geography', label:'Open geographic targeting' },
    { icon: FileText, title: 'Present your audience', detail: canEdit?'Prepare a printable report or partner-facing media kit from measured workspace data.':'Review workspace analytics and printable aggregate reports.', to:'/dashboard/analytics', label:'Open audience reporting' },
  ]
  return <section aria-label="Audience Command Center" className="space-y-4">
    <div className="border border-neutral-200 bg-white">
      <div className="px-4 sm:px-6 pt-5 pb-4 flex flex-wrap justify-between items-start gap-4">
        <div className="space-y-1"><p className="text-xs font-semibold text-brutal-green uppercase tracking-widest">Audience intelligence</p><h2 className="text-2xl font-semibold tracking-tight">Know who you can reach.</h2><p className="text-sm text-neutral-600">Current workspace evidence, separate from campaign activity.</p></div>
        <Link to="/dashboard/subscribers?view=geography" className="inline-flex items-center gap-2 bg-brutal-yellow border border-brutal-fg px-4 py-3 text-sm font-semibold focus-visible:outline-2">Explore audience <ArrowRight size={16} aria-hidden="true"/></Link>
      </div>
      <div className="grid sm:grid-cols-3 border-t border-neutral-200 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200">
        {[{icon:Users,label:'Contacts on file',value:total,hint:'Includes contacts not eligible for email.',coverage:null},{icon:ShieldCheck,label:'Email eligible',value:reach?.part??null,hint:'Confirmed, opted in and not suppressed. Not guaranteed delivery.',coverage:reach},{icon:MapPin,label:'Recorded coordinate pairs',value:location?.part??null,hint:'Both coordinates recorded; accuracy and valid ranges not verified by this count.',coverage:location}].map(metric=><div key={metric.label} className="p-4 sm:p-6 space-y-2 min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium"><metric.icon size={16} className="text-brutal-green shrink-0" aria-hidden="true"/>{metric.label}</p>
          <p className={`text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums break-words ${metric.label==='Email eligible'?'text-brutal-green':''}`}>{number(metric.value)}</p>
          {metric.coverage && metric.coverage.percent!==null && <><progress className="w-full h-2 accent-brutal-green" value={metric.coverage.part} max={metric.coverage.total} aria-label={metric.label+' coverage'}/><p className="text-xs font-medium tabular-nums">{metric.coverage.percent.toFixed(1)}% of contacts</p></>}
          <p className="text-xs text-neutral-600">{metric.hint}</p>
        </div>)}
      </div>
      <div className="border-t border-neutral-200 p-4 sm:px-6 bg-neutral-50 flex flex-wrap gap-3 justify-between items-center">
        <div><p className="text-sm font-medium">{providerBlocked?'Sending setup needs attention':providerKnown?'Provider configured and key checked':'Provider readiness not verified'}</p><p className="text-xs text-neutral-600 mt-1">Provider status and email eligibility do not guarantee that a particular broadcast can send.</p></div>
        <Link to={role==='owner'?'/dashboard/settings':'/docs/setup'} className="text-sm font-semibold text-brutal-green underline underline-offset-4">Review sending setup</Link>
      </div>
    </div>
    {total===0 ? <div className="border border-neutral-200 p-4 space-y-2"><h3 className="font-semibold">Start with your first contacts.</h3><p className="text-sm text-neutral-600">Import contacts with documented permission, or collect new opt-ins through a capture form.</p><div className="flex gap-4 flex-wrap"><Link to="/dashboard/subscribers" className="text-sm font-semibold text-brutal-green underline">Open contacts</Link>{canEdit&&<Link to="/dashboard/widgets" className="text-sm font-semibold text-brutal-green underline">Capture forms</Link>}</div></div> : <div className="space-y-3"><div><h3 className="text-lg font-semibold tracking-tight">Put your audience evidence to work.</h3><p className="text-xs text-neutral-600 mt-1">Collect, explore and report using your own workspace records. Choose the task you need.</p></div><div className={`grid gap-3 ${canEdit?'lg:grid-cols-3':'sm:grid-cols-2'}`}>{actions.map(action=><Link key={action.to} to={action.to} className="border border-neutral-200 p-4 bg-white hover:border-brutal-green focus-visible:outline-2 focus-visible:outline-offset-2 flex flex-col gap-2">
      <action.icon size={20} className="text-brutal-green" aria-hidden="true"/><h3 className="font-semibold text-sm">{action.title}</h3><p className="text-xs text-neutral-600 flex-1">{action.detail}</p><span className="inline-flex items-center gap-1 text-sm font-semibold text-brutal-green">{action.label} <ArrowRight size={14} aria-hidden="true"/></span>
    </Link>)}</div><div className="border border-neutral-200 bg-neutral-50 p-3 flex flex-wrap items-center gap-x-5 gap-y-2"><span className="text-xs font-medium text-neutral-600">Location evidence</span><Link to="/dashboard/subscribers?coordinate_source=missing" className="text-sm font-semibold text-brutal-green underline underline-offset-2">Review location gaps</Link><Link to="/dashboard/subscribers?coordinate_source=unknown" className="text-sm font-semibold text-brutal-green underline underline-offset-2">Review unknown sources</Link></div></div>}
  </section>
}
