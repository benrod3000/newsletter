import { coverageMetric, observedRate } from './analytics-metrics'

const count = n => Number.isSafeInteger(n) && n >= 0 ? n.toLocaleString('en-US') : 'Not measured'
const percent = n => Number.isFinite(n) && n >= 0 ? n.toFixed(1)+'%' : 'Not measured'
export function buildAudienceReport(overview, days, title='Audience report') {
  const period=overview?.period
  if(!period || period.days!==days || period.truncated!==false || !Number.isFinite(Date.parse(period.start)) || !Number.isFinite(Date.parse(period.end)) || Date.parse(period.end)<=Date.parse(period.start)) throw new Error('Complete reporting window required')
  const total=overview.total_subscribers
  const reach=coverageMetric(overview.reachable_email_subscribers,total)
  const location=coverageMetric(overview.located_subscribers,total)
  const metric=(label,value,detail)=>({label,value,detail})
  return {
    title:typeof title==='string' ? title.trim().slice(0,100)||'Audience report' : 'Audience report',
    period:period.start+' to '+period.end+' (UTC)',
    snapshotAt:period.end,
    audience:[
      metric('Contacts on file',count(total),'Current workspace contact records.'),
      metric('Confirmed email eligible',count(reach?.part),reach?.percent==null?'Coverage percentage not measured.':percent(reach.percent)+' of current contacts.'),
      metric('Recorded coordinate pairs',count(location?.part),location?.percent==null?'Coverage percentage not measured.':percent(location.percent)+' of current contacts.'),
    ],
    activity:[
      metric('New contact records',count(overview.new_subscribers),'Recorded creation activity, not necessarily marketing opt-ins.'),
      metric('Broadcasts sent',count(overview.campaigns_sent),'Campaigns reported by the analytics endpoint.'),
      metric('Email messages sent',count(overview.email_messages_sent),'Recorded email denominator for this window.'),
      metric('Recorded unique opens',count(overview.recorded_unique_opens),'Recorded events, not verified human attention.'),
      metric('Recorded unique clicks',count(overview.recorded_unique_clicks),'Recorded events, not verified human intent.'),
      metric('Recorded open rate',percent(observedRate(overview.avg_open_rate,overview.email_messages_sent)),'Based on recorded email activity.'),
      metric('Recorded click rate',percent(observedRate(overview.avg_click_rate,overview.email_messages_sent)),'Based on recorded email activity.'),
    ],
    notes:[
      'Current audience coverage is a snapshot, not a historical count for the selected window.',
      'Coordinate coverage counts stored pairs; it does not establish valid coordinates, accuracy or a verified address.',
      'Email eligibility is not a delivery guarantee. Review current permission before sending.',
      'Recorded engagement can be affected by automated opens, scanners and tracking restrictions.',
      'This aggregate report contains no individual contact identifiers or raw IP data. It does not attribute new acquisitions to forms or forecast attendance or sales.',
    ]
  }
}

// Build a standalone printable document using text nodes, never interpolating
// workspace or report text into markup. No external resources or telemetry.
export function renderPrintReport(doc, report, printAction) {
  const node=(tag,text,cls)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el}
  doc.title='Veloce | '+report.title
  doc.documentElement.lang='en'
  const meta=node('meta');meta.name='viewport';meta.content='width=device-width, initial-scale=1'
  const style=node('style',`
    @page{size:auto;margin:16mm}
    *{box-sizing:border-box}body{font:14px/1.45 system-ui,sans-serif;margin:0;background:#f5f5f0;color:#171717}
    main{max-width:850px;margin:30px auto;padding:28px;background:#fff}
    header{border-top:6px solid #f5e642;padding:16px 0;border-bottom:1px solid #ccc}
    .brand{font-weight:850;letter-spacing:.13em;color:#2b7657;font-size:15px}
    h1{font-size:32px;line-height:1.1;letter-spacing:-.035em;margin:12px 0;overflow-wrap:anywhere}
    h2{font-size:17px;margin:24px 0 10px}p{margin:4px 0}.meta,.detail,li{font-size:12px;color:#555}
    .metric{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 16px;padding:9px 0;border-bottom:1px solid #ddd;break-inside:avoid}
    .metric strong{font-size:17px;font-variant-numeric:tabular-nums}.detail{grid-column:1/-1}
    ul{padding-left:20px}li{margin-bottom:6px}footer{border-top:1px solid #ccc;padding-top:12px;font-size:11px;color:#555}
    button{background:#f5e642;color:#171717;border:1px solid #171717;padding:12px 16px;font:600 14px system-ui;cursor:pointer}
    .actions{margin:12px 0}button:focus-visible{outline:3px solid #2b7657;outline-offset:3px}
    @media(max-width:600px){main{margin:0;padding:16px}h1{font-size:26px}}
    @media print{body{background:white}main{margin:0;padding:0;max-width:none}.actions{display:none}h2{break-after:avoid}header{break-inside:avoid}}
  `)
  doc.head.replaceChildren(meta,style)
  const main=node('main'),header=node('header')
  header.append(node('p','VELOCE / AUDIENCE INTELLIGENCE','brand'),node('h1',report.title),node('p','Activity window: '+report.period,'meta'),node('p','Audience snapshot reported at: '+report.snapshotAt,'meta'))
  main.append(header)
  const actions=node('div',undefined,'actions'),button=node('button','Print / Save as PDF');button.type='button';button.addEventListener('click',printAction);actions.append(button);main.append(actions)
  for(const [heading,metrics] of [['Current audience',report.audience],['Recorded campaign activity',report.activity]]){
    const section=node('section');section.append(node('h2',heading))
    for(const m of metrics){const row=node('div',undefined,'metric');row.append(node('span',m.label),node('strong',m.value),node('p',m.detail,'detail'));section.append(row)}
    main.append(section)
  }
  const notes=node('section'),list=node('ul');notes.append(node('h2','How to read this report'));for(const n of report.notes)list.append(node('li',n));notes.append(list);main.append(notes,node('footer','Veloce · Audience evidence, not assumptions.'))
  doc.body.replaceChildren(main)
}
