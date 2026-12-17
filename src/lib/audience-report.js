import { coverageMetric, observedRate } from './analytics-metrics'
import { sources, validCaptureReport } from './capture-report'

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
    extraSections:[{heading:'Capture activity',metrics:[
      metric('Recorded form submissions',count(overview.lead_magnet?.submissions),'Stored submission activity, not unique people or attributed acquisitions.'),
      metric('Recorded capture clicks',count(overview.lead_magnet?.clicks),'Recorded clicks, not verified human intent.'),
    ]}],
    notes:[
      'Current audience coverage is a snapshot, not a historical count for the selected window.',
      'Coordinate coverage counts stored pairs; it does not establish valid coordinates, accuracy or a verified address.',
      'Email eligibility is not a delivery guarantee. Review current permission before sending.',
      'Recorded engagement can be affected by automated opens, scanners and tracking restrictions.',
      'This aggregate report contains no individual contact identifiers or raw IP data. It does not attribute new acquisitions to forms or forecast attendance or sales.',
    ]
  }
}

const metric=(label,value,detail)=>({label,value:count(value),detail})
const safeTitle=(title,fallback)=>typeof title==='string'?title.trim().slice(0,100)||fallback:fallback

export function buildCapturePrintReport(r,id,days,title) {
  if(!validCaptureReport(r,id,days)) throw new Error('Invalid capture evidence')
  return {
    title:safeTitle(title,'Capture intelligence report'),
    period:r.period.start+' to '+r.period.end+' (UTC)',
    snapshotAt:r.period.end,
    sections:[
      {heading:'Recorded submissions',metrics:[
        metric('Stored submission rows',r.submission_rows,'Repeated submissions count separately.'),
        metric('Unlinked submission rows',r.unlinked_submission_rows,'No current linked contact.'),
        metric('Valid submission coordinate pairs',r.submission_coordinate_pairs,'Numeric pairs, not verified addresses.'),
      ]},
      {heading:'Current linked contacts',metrics:[
        metric('Distinct linked contacts',r.distinct_linked_contacts,'Current contacts linked to stored submissions.'),
        metric('Currently email eligible',r.current_email_eligible,'Current canonical eligibility, not guaranteed delivery.'),
        metric('Current contacts with valid coordinates',r.current_contacts_with_coordinates,'Current numeric pairs, not verified addresses.'),
      ]},
      {heading:'Recorded submission location sources',metrics:sources.map(([key,label])=>metric(label,r.location_sources[key],'Recorded source label.'))},
    ],
    notes:['Contacts may predate these submissions or appear in other forms. These are not attributed acquisitions, confirmations or unique visitors.','IP-derived locations can be coarse or inaccurate. Device coordinates are not verified addresses.','Current permissions and coordinates may change.','No individual identifiers, coordinates or raw IP data are included.'],
  }
}

export function buildMarketPrintReport(result,locations,measuredAt) {
  if(!result || !Array.isArray(locations) || !Array.isArray(result.areas) || locations.length<1 || locations.length>5 || result.areas.length!==locations.length || !Number.isFinite(Date.parse(measuredAt))) throw new Error('Invalid market evidence')
  const sourceLabels={all:'All recorded sources',ip:'IP-derived',ip_estimate:'IP-derived',browser:'Device-reported',browser_reported:'Device-reported',unknown:'Unknown historical source',missing:'Missing coordinates'}
  const source=sourceLabels[result.coordinate_source]|| (result.coordinate_source===''?'All recorded sources':'Selected source filter')
  return {
    title:'Geographic audience report',
    period:'Current applied market comparison · '+source,
    snapshotAt:measuredAt,
    sections:[
      {heading:'Combined audience (deduplicated)',metrics:[
        metric('Unique matched contacts',result.unique_matched,'Contacts within one or more selected areas.'),
        metric('Unique email-eligible contacts',result.unique_email_eligible,'Current eligibility, not guaranteed delivery.'),
        metric('Eligible contacts near multiple areas',result.overlapping_email_eligible,'Overlap across selected markets.'),
        metric('Repeated eligible matches removed',result.repeated_email_matches,'Repeated matches excluded from combined count.'),
      ]},
      {heading:'Selected markets',metrics:locations.map((loc,i)=>metric(
        ([loc.city,loc.state].filter(Boolean).join(', ')||'Area '+(i+1)).slice(0,120)+' · '+loc.radius+' mi',
        result.areas[i].email_eligible,
        count(result.areas[i].matched)+' matched contacts; displayed value is email eligible.'
      ))},
    ],
    notes:['Only the applied areas and location source are represented. Individual market counts can overlap.','Saved coordinates may be approximate and do not establish home addresses.','These are not forecasts of sales, attendance or delivery. Current permission can change.','No individual contact identifiers, raw IP addresses or precise coordinates are included.'],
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
    .media-kit header{padding:24px 0}.media-kit h1{font-size:38px}.media-kit .subtitle{font-size:17px;color:#2b7657;font-weight:600;margin:10px 0}.media-kit .metric strong{font-size:23px;color:#2b7657}.media-kit h2{border-bottom:1px solid #171717;padding-bottom:6px}.media-kit .metric span{overflow-wrap:anywhere}.media-kit .metric strong{overflow-wrap:anywhere}.actions{margin:12px 0}button:focus-visible{outline:3px solid #2b7657;outline-offset:3px}
    @media(max-width:600px){main{margin:0;padding:16px}h1{font-size:26px}}
    @media print{body{background:white}main{margin:0;padding:0;max-width:none}.actions{display:none}h2{break-after:avoid}header{break-inside:avoid}}
  `)
  doc.head.replaceChildren(meta,style)
  const main=node('main',undefined,report.variant==='media-kit'?'media-kit':undefined),header=node('header')
  header.append(node('p','VELOCE / AUDIENCE INTELLIGENCE','brand'),node('h1',report.title))
  if(report.subtitle)header.append(node('p',report.subtitle,'subtitle'))
  header.append(node('p','Reporting scope: '+report.period,'meta'),node('p','Audience snapshot reported at: '+report.snapshotAt,'meta'))
  main.append(header)
  const actions=node('div',undefined,'actions'),button=node('button','Print / Save as PDF');button.type='button';button.addEventListener('click',printAction);actions.append(button);main.append(actions)
  const sections=report.sections??[{heading:'Current audience',metrics:report.audience},{heading:'Recorded campaign activity',metrics:report.activity},...(report.extraSections??[])]
  for(const {heading,metrics} of sections){
    const section=node('section');section.append(node('h2',heading))
    for(const m of metrics){const row=node('div',undefined,'metric');row.append(node('span',m.label),node('strong',m.value),node('p',m.detail,'detail'));section.append(row)}
    main.append(section)
  }
  const notes=node('section'),list=node('ul');notes.append(node('h2','How to read this report'));for(const n of report.notes)list.append(node('li',n));notes.append(list);main.append(notes,node('footer','Veloce · Audience evidence, not assumptions.'))
  doc.body.replaceChildren(main)
}
