import { buildAudienceReport } from './audience-report'
import { coverageMetric } from './analytics-metrics'
import { LOCATION_SOURCES } from './location-source'

// External sharing uses coarse lower bounds rather than exact or small counts.
export function shareableCount(n) {
  if(!Number.isSafeInteger(n)||n<0)return 'Not measured'
  if(n<20)return 'Not disclosed'
  return (Math.floor(n/10)*10).toLocaleString('en-US')+'+'
}
const metric=(label,n,detail)=>({label,value:shareableCount(n),detail})
const clean=(s,max)=>typeof s==='string'?s.replace(/[\r\n\t]+/g,' ').trim().slice(0,max):''
export function buildMediaKit({overview,days,subject,purpose,market}) {
  const base=buildAudienceReport(overview,days)
  const total=overview.total_subscribers
  const reach=coverageMetric(overview.reachable_email_subscribers,total)
  const located=coverageMetric(overview.located_subscribers,total)
  const purposeLabels={general:'Audience introduction',booking:'Booking and touring',partners:'Partnerships and sponsorships',press:'Press and management'}
  if(!Object.hasOwn(purposeLabels,purpose))throw new Error('Invalid media kit purpose')
  const name=clean(subject,80)
  if(!name)throw new Error('Name required')
  const sections=[
    {heading:'Owned audience',metrics:[
      metric('Contact records',total,'Current workspace records; not social followers.'),
      metric('Email-eligible contacts',reach?.part,'Current confirmed marketing eligibility; not guaranteed delivery.'),
      metric('Contacts with recorded coordinates',located?.part,'Recorded pairs; not verified home addresses.'),
    ]},
    {heading:'Recorded activity · last '+days+' days',metrics:[
      metric('New contact records',overview.new_subscribers,'Newly created records, not net growth or necessarily new opt-ins.'),
      metric('Form submissions',overview.lead_magnet?.submissions,'Submission events, not unique people.'),
      metric('Email messages sent',overview.email_messages_sent,'Recorded sends, not guaranteed delivery.'),
    ]},
  ]
  const notes=[
    'All disclosed counts are rounded down to the nearest ten and shown as lower bounds. Counts below twenty are not disclosed; unavailable data is not measured. These rules reduce detail but do not guarantee anonymity.',
    'Current audience records and period activity are different measurements. Eligibility and location can change.',
    'This document is prepared by the workspace operator from Veloce records; it is not an independent certification of the audience.',
    'No predictions of ticket sales, attendance, campaign delivery or commercial performance. Review before sharing externally.',
  ]
  if(market){
    const {result,locations,measuredAt}=market
    if(!Array.isArray(locations)||!Array.isArray(result?.areas)||locations.length!==result.areas.length||locations.length<2||locations.length>5||!Number.isFinite(Date.parse(measuredAt)))throw new Error('Invalid market evidence')
    const label=LOCATION_SOURCES.find(([key])=>key===result.coordinate_source)?.[1]
    if(!label)throw new Error('Invalid source')
    const metrics=[]
    locations.forEach((loc,i)=>{
      const area=result.areas[i]
      if(!Number.isSafeInteger(area?.matched)||!Number.isSafeInteger(area?.email_eligible)||area.email_eligible<0||area.matched<area.email_eligible)throw new Error('Invalid market count')
      const city=clean(loc.city,60),state=clean(loc.state,60)
      // No precise area labels or small/narrow geographic cohorts in external kits.
      if(!city||!Number.isFinite(loc.radius)||loc.radius<10||area.email_eligible<20)return
      metrics.push(metric([city,state].filter(Boolean).join(', ')+' · '+loc.radius+' mi',area.email_eligible,'Current eligible contacts within this selected area.'))
    })
    sections.push({heading:'Selected markets · '+label,metrics:metrics.length?metrics:[{label:'Market evidence',value:'Not disclosed',detail:'No named areas meet the external-sharing rules.'}]})
    notes.push('Market comparison received at '+new Date(measuredAt).toISOString()+'. Separate from the analytics window; selected markets may overlap and are not an exhaustive ranking. Only named areas with a radius of at least 10 miles and at least 20 eligible contacts are shown. Do not add the market counts together.')
  }
  return {title:name+' | Audience media kit',subtitle:purposeLabels[purpose],variant:'media-kit',period:base.period,snapshotAt:base.snapshotAt,sections,notes}
}
