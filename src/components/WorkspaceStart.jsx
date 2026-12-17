import {Link} from 'react-router-dom'
import {ArrowRight,CheckCircle, Circle, HelpCircle} from 'lucide-react'
import {coverageMetric} from '../lib/analytics-metrics'

const validCount=n=>Number.isSafeInteger(n)&&n>=0

export function startEvidence(stats,provider,role){
  if(role!=='owner'&&role!=='editor')return null
  const total=validCount(stats?.total_subscribers)?stats.total_subscribers:null
  const eligible=coverageMetric(stats?.reachable_email_subscribers,total)?.part??null
  const ready=provider?.configured===false||provider?.key_valid===false?'needs attention':
    provider?.configured===true&&provider?.key_valid===true?'recorded':'unknown'
  const noActivity=stats?.campaigns_sent===0&&stats?.period?.truncated===false
  if(total===null||!(total===0||eligible===0||ready==='needs attention'||(eligible>0&&noActivity)))return null
  return {
    total,eligible,ready,
    steps:[
      {title:'Build your contact base',status:total>0?'recorded':'needs attention',detail:total>0?'Contact records exist. Review their permission before sending.':'Create an opt-in form or import a permission-based list.',to:total>0?'/dashboard/subscribers':'/dashboard/widgets',label:total>0?'Review contacts':'Create capture form'},
      {title:'Check email eligibility',status:eligible===null?'unknown':eligible>0?'recorded':'needs attention',detail:eligible===null?'Eligibility could not be measured.':eligible>0?'Eligible contacts are recorded; review your selected audience.':'Review confirmation, consent and suppression before sending.',to:'/dashboard/subscribers',label:'Review eligibility'},
      {title:'Prepare your sending account',status:ready,detail:ready==='recorded'?'Provider configuration and key check are recorded; delivery is not guaranteed.':role==='owner'?'Configure your provider and verify sender details.':'Ask your workspace owner to configure and verify sending.',to:role==='owner'?'/dashboard/settings':'/docs/setup',label:role==='owner'?'Review sending setup':'Read provider guide'},
      {title:'Compose and test a broadcast',status:'next',detail:'Draft a message, test with an address you control and review current eligibility before sending.',to:'/dashboard/campaigns',label:'Open broadcasts'}
    ]
  }
}

const states={
  recorded:{label:'Evidence recorded',Icon:CheckCircle},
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
      <h2 className="text-2xl font-semibold tracking-tight">{evidence.total===0?'Build an audience you own.':'Prepare your audience for outreach.'}</h2>
      <p className="text-sm text-neutral-600">Start with your contacts and their permission. You can explore the product before setting up email delivery.</p>
    </div>
    <div className="border border-neutral-200 bg-neutral-50 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex-1 min-w-[160px]"><p className="font-semibold text-sm">See what a populated workspace can do.</p><p className="text-xs text-neutral-600 mt-1">Try geographic planning and audience insights with fictional data. No emails are sent or contacts saved.</p></div>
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
    <p className="text-xs text-neutral-600">These states reflect available workspace evidence, not a completed checklist or approval to send. No action runs automatically.</p>
  </section>
}
