import {coverageMetric} from './analytics-metrics'

const validCount=n=>Number.isSafeInteger(n)&&n>=0

export function startEvidence(stats,provider,role){
  if(role!=='owner'&&role!=='editor')return null
  const total=validCount(stats?.total_subscribers)?stats.total_subscribers:null
  const eligible=coverageMetric(stats?.reachable_email_subscribers,total)?.part??null
  const sandbox=provider?.sandbox_mode===true
  const ready=sandbox?'unknown':provider?.configured===false||provider?.key_valid===false?'needs attention':
    provider?.configured===true&&provider?.key_valid===true?'recorded':'unknown'
  const noActivity=stats?.campaigns_sent===0&&stats?.period?.truncated===false
  if(total===null||!(total===0||eligible===0||ready==='needs attention'||(eligible>0&&noActivity)))return null
  return {
    total,eligible,ready,
    steps:[
      {title:'Add your contacts',status:total>0?'recorded':'needs attention',detail:total>0?'You have contacts on file. Check who opted in before you send.':'Collect signups with a form or import a list of people who opted in.',to:total>0?'/dashboard/subscribers':'/dashboard/widgets',label:total>0?'Review contacts':'Create capture form'},
      {title:'Check email eligibility',status:eligible===null?'unknown':eligible>0?'recorded':'needs attention',detail:eligible===null?'We couldn’t confirm how many contacts you can email.':eligible>0?'Some contacts qualify for email. Check who’s in the group you picked.':'No one qualifies for email yet. Check confirmation, consent and suppression.',to:'/dashboard/subscribers',label:'Review eligibility'},
      {title:'Prepare your sending account',status:ready,detail:sandbox?'Sandbox is on. Broadcasts are simulated and provider tests are disabled.':ready==='recorded'?'The key passed its check. Confirm your sender with the provider before sending.':role==='owner'?(provider?.key_valid===false?'Your provider rejected the key. Check the saved credentials before sending.':provider?.configured===false?'Set up email delivery and verify your sender. You can import contacts first.':'We couldn’t verify your sending setup. Review your provider and sender details.'):'Ask your workspace owner to configure and verify sending.',to:role==='owner'?'/dashboard/settings#email-delivery':'/docs/setup',label:role==='owner'?'Review sending setup':'Read provider guide'},
      {title:'Compose and test a broadcast',status:'next',detail:sandbox?'You can draft a broadcast and review the audience without sending email.':'Send a test to yourself. Open it on your phone, check the links and review who can receive the broadcast.',to:'/dashboard/campaigns',label:'Open broadcasts'}
    ]
  }
}

