export type TourLocation = {lat:number;lng:number;radius:number;city?:string;state?:string}
export type TourComparison = {
  areas:{matched:number;email_eligible:number}[];
  unique_matched:number;unique_email_eligible:number;
  overlapping_email_eligible:number;repeated_email_matches:number;
  coordinate_source:string;
}
export const marketName=(loc:TourLocation,i:number)=>[loc.city,loc.state].filter(Boolean).join(', ')||'Area '+(i+1)

// Only explicit market coordinates, no subscriber identifiers, go into the link.
export function stopContactLink(loc:TourLocation,source:string) {
  return '/dashboard/subscribers?'+new URLSearchParams({view:'geography',area:[loc.lat,loc.lng,loc.radius].join(','),coordinate_source:source}).toString()
}

export function tourReport(locations:TourLocation[], result:TourComparison, dates:string[], title:string, measuredAt:string) {
  if(locations.length!==result.areas.length) throw new Error('Mismatched tour preview')
  const clean=(s:string)=>s.replace(/[\r\n\t]+/g,' ').trim().slice(0,160)
  const stops=locations.map((loc,i)=>({
    loc,i,date:dates[i]||'',counts:result.areas[i]
  })).sort((a,b)=>a.date&&b.date?a.date.localeCompare(b.date)||a.i-b.i:a.date?-1:b.date?1:a.i-b.i)
  return [
    'VELOCE | TOUR PLANNER',
    clean(title)||'Untitled tour',
    'Preview generated: '+measuredAt,
    'Location source: '+result.coordinate_source,
    '',
    ...stops.flatMap(({loc,i,date,counts})=>[
      (date||'Date not set')+' | '+clean(marketName(loc,i))+' | '+loc.radius+' mi',
      '  Matching contacts: '+counts.matched+' | Email eligible: '+counts.email_eligible
    ]),
    '',
    'Unique matching contacts: '+result.unique_matched,
    'Unique email-eligible contacts: '+result.unique_email_eligible,
    'Eligible contacts near multiple stops: '+result.overlapping_email_eligible,
    'Repeated eligible matches removed from combined count: '+result.repeated_email_matches,
    '',
    'Dates are planning notes, not scheduled sends.',
    'Counts are a read-only preview and can change; recheck eligibility during broadcast review.',
    'Saved locations may be approximate. No ticket demand, attendance or delivery forecast.',
    'Aggregate report only; no contact identifiers.'
  ].join('\n')
}
