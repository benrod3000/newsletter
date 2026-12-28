import {Link} from 'react-router-dom'
import {ArrowRight} from 'lucide-react'
import {startEvidence} from '../lib/workspace-start'

const choices = [
  {id:'csv',label:'Import CSV', to:'/dashboard/subscribers?import=csv', detail:'Bring in a list of people who opted in.'},
  {id:'form',label:'Create capture form', to:'/dashboard/widgets', detail:'Collect your first signup with a link or a form on your site.'},
  {id:'demo',label:'Explore sample workspace', to:'/demo', detail:'Try an LA presale with fictional contacts. It won’t save contacts or send email.'},
]

const labels = {recorded:'On file','needs attention':'Action needed',unknown:'Not verified',next:'When ready'}

export default function WorkspaceStart({stats,provider,role,setupLater=false}){
  const evidence=startEvidence(stats,provider,role)
  if(!evidence)return null
  if(evidence.total>0){
    const needsEligibility=evidence.eligible===0
    const needsProvider=evidence.ready==='needs attention'
    const setup=evidence.steps[2]
    return <section aria-label="Workspace start guide" className="border border-neutral-200 bg-white p-4 space-y-2">
      <h2 className="text-lg font-semibold">{needsEligibility?'No contacts qualify for email yet.':'Check your sending setup.'}</h2>
      {needsEligibility && <p className="text-sm text-neutral-600">Check confirmation, permission and suppression in Contacts. Importing the same list again won’t change existing permissions.</p>}
      {needsProvider && <p className="text-sm text-neutral-600">{setup.detail}</p>}
      <div className="flex flex-wrap gap-x-5 text-sm font-semibold text-brutal-green underline underline-offset-2">
        {needsEligibility && <Link className="inline-flex items-center min-h-11" to="/dashboard/subscribers">Review eligibility</Link>}
        {needsProvider && <Link className="inline-flex items-center min-h-11" to={setup.to}>{setup.label}</Link>}
        <Link className="inline-flex items-center min-h-11" to="/dashboard/campaigns">Open broadcasts</Link>
      </div>
    </section>
  }
  const setup=evidence.steps[2]
  return <section aria-label="Workspace start guide" className="border border-neutral-200 bg-white p-4 sm:p-6 space-y-4">
    <div>
      <p className="text-xs uppercase tracking-widest font-semibold text-brutal-green">Getting started</p>
      <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mt-1">Where would you like to start?</h2>
    </div>
    <div className="divide-y divide-neutral-200 border border-neutral-200">
      {choices.map(({id,to,label,detail})=><Link key={to} to={to} aria-label={label} aria-describedby={`start-${id}`}
        className="flex items-center gap-3 min-h-11 p-3 sm:p-4 hover:bg-brutal-yellow/20 focus-visible:outline-2 focus-visible:outline-offset-2">
        <span className="flex-1 min-w-0">
          <span className="block font-semibold text-base">{label}</span>
          <span id={`start-${id}`} className="block text-sm text-neutral-600 mt-0.5">{detail}</span>
        </span>
        <ArrowRight size={18} aria-hidden="true" className="shrink-0 text-brutal-green"/>
      </Link>)}
    </div>
    <div className="border-t border-neutral-200 pt-3">
      <h3 className="text-sm font-semibold">{setupLater ? 'Before your first send' : <>Email delivery · <span>{labels[setup.status]}</span></>}</h3>
      <p className="text-sm text-neutral-600 mt-1">{setup.detail}</p>
      <div className="flex flex-wrap gap-x-5 text-sm font-semibold text-brutal-green underline underline-offset-2">
        <Link className="inline-flex items-center min-h-11" to={setup.to}>{setup.label}</Link>
        <Link className="inline-flex items-center min-h-11" to="/dashboard/campaigns">Open broadcasts</Link>
        <Link className="inline-flex items-center min-h-11" to="/docs/quickstart">Read the broadcast guide</Link>
      </div>
    </div>
  </section>
}
