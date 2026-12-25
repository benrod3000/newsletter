import {Link} from 'react-router-dom'
import {ArrowRight,CheckCircle, Circle, HelpCircle} from 'lucide-react'
import {startEvidence} from '../lib/workspace-start'

const states={
  recorded:{label:'On file',Icon:CheckCircle},
  'needs attention':{label:'Action needed',Icon:Circle},
  unknown:{label:'Not verified',Icon:HelpCircle},
  next:{label:'When ready',Icon:Circle}
}

export default function WorkspaceStart({stats,provider,role}){
  const evidence=startEvidence(stats,provider,role)
  if(!evidence)return null
  return <section aria-label="Workspace start guide" className="border border-neutral-200 bg-white p-4 sm:p-6 space-y-4">
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-widest font-semibold text-brutal-green">Getting started</p>
      <h2 className="text-2xl font-semibold tracking-tight">{evidence.total===0?'Start with your first signup.':'Who can you email?'}</h2>
      <p className="text-sm text-neutral-600">{evidence.total===0?'Already have a list? Import a CSV of people who opted in. Otherwise, put a signup form on your site. You can set up email delivery later.':'Check who opted in and who can receive email before you pick a list for your broadcast.'}</p>
    </div>
    <div className="border border-neutral-200 bg-neutral-50 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex-1 min-w-[160px]"><p className="font-semibold text-sm">Want to try it first?</p><p className="text-xs text-neutral-600 mt-1">Pick a radius around LA and see how many fans you could email. The demo uses fictional contacts. It won’t save contacts or send email.</p></div>
      <Link to="/demo" className="inline-flex items-center gap-2 border border-brutal-fg bg-brutal-yellow px-3 py-2 text-sm font-semibold">Explore sample workspace <ArrowRight size={15} aria-hidden="true"/></Link>
    </div>
    <div className="space-y-2">{evidence.steps.map(step=>{
      const state=states[step.status]
      return <div key={step.title} className="border border-neutral-200 p-3 flex gap-3 items-start flex-wrap sm:flex-nowrap">
        <state.Icon className={step.status==='recorded'?'text-brutal-green shrink-0':'text-neutral-500 shrink-0'} size={20} aria-hidden="true"/>
        <div className="flex-1 min-w-[150px]"><p className="text-sm font-semibold">{step.title}</p><p className="text-xs font-medium text-neutral-600 mt-1">{state.label}</p><p className="text-xs text-neutral-600 mt-1">{step.detail}</p></div>
        <Link to={step.to} className="text-sm font-semibold text-brutal-green underline underline-offset-2">{step.label}</Link>
      </div>
    })}</div>
    <div className="flex flex-wrap gap-x-4 gap-y-2"><Link to="/dashboard/subscribers" className="text-sm font-semibold text-brutal-green underline underline-offset-2">Open contacts / import CSV</Link><Link to="/docs/quickstart" className="text-sm font-semibold text-brutal-green underline underline-offset-2">Read the broadcast guide</Link></div>
    <p className="text-xs text-neutral-600">These steps show what’s on file. You’ll still need to review each broadcast. Nothing sends automatically from this guide.</p>
  </section>
}
