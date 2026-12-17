export const sources = [
  ['ip_estimate','IP-derived location'],
  ['browser_reported','Device location shared'],
  ['disabled','Location collection disabled'],
  ['unavailable','Location unavailable'],
  ['unknown','Unknown historical source'],
]
const isCount = n => Number.isSafeInteger(n) && n >= 0
export function validCaptureReport(r,id,days) {
  if(!r || r.widget_id!==id || r.period?.days!==days) return false
  if(!Number.isFinite(Date.parse(r.period.start)) || !Number.isFinite(Date.parse(r.period.end)) || Date.parse(r.period.end)-Date.parse(r.period.start)!==days*86400000) return false
  const n=r.submission_rows,linked=r.distinct_linked_contacts,unlinked=r.unlinked_submission_rows
  return [n,linked,unlinked,r.current_email_eligible,r.current_contacts_with_coordinates,r.submission_coordinate_pairs].every(isCount) &&
    unlinked<=n && linked<=n-unlinked && r.current_email_eligible<=linked &&
    r.current_contacts_with_coordinates<=linked && r.submission_coordinate_pairs<=n &&
    sources.every(([key])=>isCount(r.location_sources?.[key])) &&
    sources.reduce((sum,[key])=>sum+r.location_sources[key],0)===n
}
