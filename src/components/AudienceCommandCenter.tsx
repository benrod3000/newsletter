import ContactSources, { type SourceReport } from './ContactSources'
import RecentCities, { type CityReport } from './RecentCities'
import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, ShieldCheck, Users, Target, FileText, Globe } from 'lucide-react'
import { coverageMetric } from '../lib/analytics-metrics'
import { NOT_MEASURED } from '../lib/format'

type Stats = CityReport & SourceReport & { total_subscribers?: number | null; reachable_email_subscribers?: number | null; located_subscribers?: number | null }
type Provider = { sandbox_mode?: boolean; configured?: boolean; key_valid?: boolean | null; platform_key?: boolean }
function validCount(n: unknown): n is number { return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 }
export function commandCenterEvidence(stats: Stats | null) {
  const total = validCount(stats?.total_subscribers) ? stats.total_subscribers : null
  const reach = coverageMetric(stats?.reachable_email_subscribers, total)
  const location = coverageMetric(stats?.located_subscribers, total)
  return { total, reach, location }
}
const number = (n: number | null) => n === null ? NOT_MEASURED : n.toLocaleString()

export default function AudienceCommandCenter({stats, provider, role, workspaceId}: {workspaceId?:string;stats:Stats|null;provider:Provider|null;role:string|null}) {
  const {total,reach,location} = commandCenterEvidence(stats)
  const gaps = location?.missing ?? 0
  const noCoordinates = gaps > 0 && location?.part === 0
  const gapPath = '/dashboard/subscribers?coordinate_source=missing'
  const canEdit = role === 'owner' || role === 'editor'
  const providerBlocked = provider?.configured === false || provider?.key_valid === false
  const providerKnown = provider?.configured === true && provider?.key_valid === true
  const actions = [
    ...(canEdit?[{ icon: Globe, title: 'Build your audience', detail: 'Put a signup form on your site or share a link in your Instagram bio.', to:'/dashboard/widgets', label:'Open Capture Forms' }]:[]),
    { icon: Target, title: 'Where are your fans?', detail: 'Set a radius around a venue and see how many fans you can email nearby.', to:'/dashboard/subscribers?view=geography', label:'Open Audience Atlas' },
    { icon: FileText, title: 'Share your numbers', detail: canEdit?'Put together a report or a media kit for a promoter.':'See audience totals and open a printable report.', to:'/dashboard/analytics', label:'Open Audience Passport' },
  ]
  return <section aria-label="Audience overview" className="space-y-4">
    <div className="border border-neutral-200 bg-white">
      <div className="px-4 sm:px-6 pt-5 pb-4 flex flex-wrap justify-between items-start gap-4">
        <div className="space-y-1"><p className="text-xs font-semibold text-brutal-green uppercase tracking-widest">Audience intelligence</p><h2 className="font-heading uppercase text-3xl leading-tight">Know who you can reach.</h2>
          {gaps > 0 ? <>
            <p className="text-sm font-medium">{number(gaps)} {gaps === 1 ? 'contact is' : 'contacts are'} missing coordinates and won’t appear in a radius search.</p>
            <p className="text-sm text-neutral-600">Widening the circle won’t include them. The review also shows invalid coordinates, so you may see more contacts there.</p>
            {!noCoordinates && <Link to={gapPath} className="inline-flex items-center min-h-11 text-sm font-semibold text-brutal-green underline underline-offset-2">Review location gaps</Link>}
          </> : <p className="text-sm text-neutral-600">These are today’s contact counts. For opens and clicks, head to Analytics.</p>}
        </div>
        <Link to={total === 0 ? '/demo' : noCoordinates ? gapPath : '/dashboard/subscribers?view=geography'} className="inline-flex items-center gap-2 bg-brutal-yellow border border-brutal-fg px-4 py-3 text-sm font-semibold focus-visible:outline-2">{total === 0 ? 'Try the LA presale demo' : noCoordinates ? 'Review location gaps' : 'Explore Audience Atlas'} <ArrowRight size={16} aria-hidden="true"/></Link>
      </div>
      {workspaceId && <ContactSources stats={stats} canEdit={canEdit} />}
      <RecentCities stats={stats} workspaceId={workspaceId} />
      <div className="grid sm:grid-cols-3 border-t border-neutral-200 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200">
        {[{icon:Users,label:'Contacts on file',value:total,hint:'Includes contacts not eligible for email.',coverage:null},{icon:ShieldCheck,label:'Email eligible',value:reach?.part??null,hint:'Confirmed, opted in and not suppressed. Not guaranteed delivery.',coverage:reach},{icon:MapPin,label:'Contacts with coordinates',value:location?.part??null,hint:'Both latitude and longitude are on file. This count doesn’t check their range or accuracy.',coverage:location}].map(metric=><div key={metric.label} className="p-4 sm:p-6 space-y-2 min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium"><metric.icon size={16} className="text-brutal-green shrink-0" aria-hidden="true"/>{metric.label}</p>
          <p className={`text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums break-words ${metric.label==='Email eligible'?'text-brutal-green':''}`}>{number(metric.value)}</p>
          {metric.coverage && metric.coverage.percent!==null && <><progress className="w-full h-2 accent-brutal-green" value={metric.coverage.part} max={metric.coverage.total} aria-label={metric.label+' coverage'}/><p className="text-xs font-medium tabular-nums">{metric.coverage.percent.toFixed(1)}% of contacts</p></>}
          <p className="text-xs text-neutral-600">{metric.hint}</p>
        </div>)}
      </div>
      <div className="border-t border-neutral-200 p-4 sm:px-6 bg-neutral-50 flex flex-wrap gap-3 justify-between items-center">
        <div><p className="text-sm font-medium">{provider?.sandbox_mode?'Sandbox is on. Broadcasts are simulated.':providerBlocked?'Sending setup needs attention':providerKnown?'Provider configured and key checked':'Provider readiness not verified'}</p><p className="text-xs text-neutral-600 mt-1">Provider status and email eligibility do not guarantee that a particular broadcast can send.</p></div>
        <Link to={role==='owner'?'/dashboard/settings#email-delivery':'/docs/setup'} className="text-sm font-semibold text-brutal-green underline underline-offset-4">Review sending setup</Link>
      </div>
    </div>
    {total===0 ? (canEdit?null:<div className="border border-neutral-200 p-4 space-y-2"><h3 className="font-semibold">No contacts on file yet.</h3><p className="text-sm text-neutral-600">Explore the sample workspace or review your current contacts.</p><div className="flex gap-4 flex-wrap"><Link to="/dashboard/subscribers" className="text-sm font-semibold text-brutal-green underline">Open contacts</Link><Link to="/demo" className="text-sm font-semibold text-brutal-green underline">Explore sample data</Link></div></div>) : <div className="space-y-3"><div><h3 className="text-lg font-semibold tracking-tight">What do you want to do next?</h3><p className="text-xs text-neutral-600 mt-1">{canEdit?'Start with a signup form, a map or a report.':'Explore your audience on the map or open a report.'}</p></div><div className={`grid gap-3 ${canEdit?'lg:grid-cols-3':'sm:grid-cols-2'}`}>{actions.map(action=><Link key={action.to} to={action.to} className="border border-neutral-200 p-4 bg-white hover:border-brutal-green focus-visible:outline-2 focus-visible:outline-offset-2 flex flex-col gap-2">
      <action.icon size={20} className="text-brutal-green" aria-hidden="true"/><h3 className="font-semibold text-sm">{action.title}</h3><p className="text-xs text-neutral-600 flex-1">{action.detail}</p><span className="inline-flex items-center gap-1 text-sm font-semibold text-brutal-green">{action.label} <ArrowRight size={14} aria-hidden="true"/></span>
    </Link>)}</div><div className="border border-neutral-200 bg-neutral-50 p-3 flex flex-wrap items-center gap-x-5 gap-y-2"><span className="text-xs font-medium text-neutral-600">Location details</span>{gaps === 0 && <Link to={gapPath} className="text-sm font-semibold text-brutal-green underline underline-offset-2">Check for missing or invalid coordinates</Link>}<Link to="/dashboard/subscribers?coordinate_source=unknown" className="text-sm font-semibold text-brutal-green underline underline-offset-2">Review unknown sources</Link></div></div>}
  </section>
}
