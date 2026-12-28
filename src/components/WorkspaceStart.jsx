import {Link} from 'react-router-dom'
import {ArrowRight,CheckCircle, Circle, HelpCircle} from 'lucide-react'
import {startEvidence} from '../lib/workspace-start'

const states={
  recorded:{label:'On file',Icon:CheckCircle},
  'needs attention':{label:'Action needed',Icon:Circle},
  unknown:{label:'Not verified',Icon:HelpCircle},
  next:{label:'When ready',Icon:Circle}
}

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
  return <section aria-label="Workspace start guide" className="border border-neutral-200 bg-white p-4 sm:p-6 space-y-4">
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-widest font-semibold text-brutal-green">Getting started</p>
      <h2 className="text-2xl font-semibold tracking-tight">Start with your first signup.</h2>
      <p className="text-sm text-neutral-600">Already have permission to email your list? Import it here. Starting from scratch? Share a signup form. You can set up delivery later.</p>
    </div>
    <div className="flex flex-wrap gap-3">
      <Link to="/dashboard/widgets" className="inline-flex items-center min-h-11 border border-brutal-fg bg-brutal-yellow px-4 text-sm font-semibold">Create capture form</Link>
      <Link to="/dashboard/subscribers?import=csv" className="inline-flex items-center min-h-11 border border-neutral-300 px-4 text-sm font-semibold">Import CSV</Link>
    </div>
    <div className="border border-neutral-200 bg-neutral-50 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex-1 min-w-[160px]"><p className="font-semibold text-sm">Want to try it first?</p><p className="text-xs text-neutral-600 mt-1">Pick a radius around LA and see how many fans you could email. The demo uses fictional contacts. It won’t save contacts or send email.</p></div>
      <Link to="/demo" className="inline-flex items-center gap-2 text-brutal-green underline underline-offset-2 min-h-11 text-sm font-semibold">Explore sample workspace <ArrowRight size={15} aria-hidden="true"/></Link>
    </div>
    <div className="space-y-2">{evidence.steps.slice(2).map(step=>{
      const state=setupLater && step===evidence.steps[2] ? {...states.next,label:'Before your first send'} : states[step.status]
      return <div key={step.title} className="border border-neutral-200 p-3 flex gap-3 items-start flex-wrap sm:flex-nowrap">
        <state.Icon className={step.status==='recorded'?'text-brutal-green shrink-0':'text-neutral-500 shrink-0'} size={20} aria-hidden="true"/>
        <div className="flex-1 min-w-[150px]"><p className="text-sm font-semibold">{step.title}</p><p className="text-xs font-medium text-neutral-600 mt-1">{state.label}</p><p className="text-xs text-neutral-600 mt-1">{step.detail}</p></div>
        <Link to={step.to} className="text-sm font-semibold text-brutal-green underline underline-offset-2">{step.label}</Link>
      </div>
    })}</div>
    <div className="flex flex-wrap gap-x-4 gap-y-2"><Link to="/docs/quickstart" className="text-sm font-semibold text-brutal-green underline underline-offset-2">Read the broadcast guide</Link></div>
    <p className="text-xs text-neutral-600">These steps show what’s on file. You’ll still need to review each broadcast. Nothing sends automatically from this guide.</p>
  </section>
}
