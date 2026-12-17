import { describe,it,expect } from 'vitest'
import { stopContactLink,tourReport } from './tour-plan'
import { contactEntry } from './contact-entry'
const locations=[{lat:33,lng:-117,radius:25,city:'Market A'},{lat:34,lng:-118,radius:10,city:'Market B'}]
const result={areas:[{matched:5,email_eligible:3},{matched:4,email_eligible:3}],unique_matched:7,unique_email_eligible:5,overlapping_email_eligible:1,repeated_email_matches:1,coordinate_source:'unknown'}
describe('workspace tour plans',()=>{
  it('opens exactly one stop with the selected source',()=>{
    const link=stopContactLink(locations[0],'unknown')
    const entry=contactEntry(new URL(link,'https://example.invalid').search)
    expect(entry.invalid).toBe(false)
    expect(entry.source).toBe('unknown')
    expect(entry.radius.locations).toEqual([{lat:33,lng:-117,radius:25,city:'',state:'',zip:''}])
  })
  it('sorts dates while keeping each count attached to its original stop',()=>{
    const report=tourReport(locations,result,['2027-03-02','2027-03-01'],'Sample tour','2026-12-16T20:00:00Z')
    expect(report.indexOf('2027-03-01 | Market B')).toBeLessThan(report.indexOf('2027-03-02 | Market A'))
    expect(report).toContain('Market B | 10 mi\n  Matching contacts: 4 | Email eligible: 3')
    expect(report).toContain('Unique email-eligible contacts: 5')
    expect(report).toContain('Dates are planning notes, not scheduled sends.')
  })
  it('does not produce a report for mismatched results',()=>{
    expect(()=>tourReport(locations,{...result,areas:[]},[],'','')).toThrow()
  })
})
