import { describe, expect, it } from 'vitest'
import { buildBlueprint, blueprintText } from './AudienceBlueprint'
const contacts=[
  {id:'a',email:'a@example.com',latitude:34.0522,longitude:-118.2437,status:'Eligible',coordinate_source:'ip_estimate'},
  {id:'b',email:'b@example.com',latitude:34.0522,longitude:-118.2437,status:'Eligible',coordinate_source:null},
  {id:'c',email:'c@example.com',latitude:34.0522,longitude:-118.2437,status:'Unsubscribed',coordinate_source:'ip_estimate'},
  {id:'d',email:'d@example.com',latitude:null,longitude:null,status:'Eligible',coordinate_source:null},
  {id:'e',email:'e@example.com',latitude:31.3,longitude:-118.2437,status:'Eligible',coordinate_source:'browser_reported'},
]
describe('audience blueprint',()=>{
  it('applies permission and location evidence to the same audience',()=>{
    const all=buildBlueprint(contacts,'opening')
    expect(all.inRange).toBe(3)
    expect(all.candidates.map(c=>c.id)).toEqual(['a','b'])
    const known=buildBlueprint(contacts,'opening',true)
    expect(known.candidates.map(c=>c.id)).toEqual(['a'])
    expect(known.excludedUnknown).toBe(1)
    expect(known.missing).toBe(1)
    expect(known.unknown).toBe(1)
  })
  it('exports aggregate fictional counts without email addresses',()=>{
    const report=blueprintText(buildBlueprint(contacts,'opening',true),true)
    expect(report).toContain('FICTIONAL SAMPLE WORKSPACE')
    expect(report).toContain('Final candidate audience: 1')
    expect(report).not.toContain('@example.com')
  })
  it('does not invent candidates for an empty workspace',()=>{
    expect(buildBlueprint([],'local').candidates).toEqual([])
  })
})
