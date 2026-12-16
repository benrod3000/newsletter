import { describe, expect, it } from 'vitest'
import { healthCohort } from './AudienceHealth'
import { coordinateLabel } from './AudiencePassport'

const records=[
  {id:'a',latitude:0,longitude:0,status:'Eligible',coordinate_source:'ip_estimate'},
  {id:'b',latitude:32,longitude:-117,status:'Unsubscribed',coordinate_source:null},
  {id:'c',latitude:null,longitude:null,status:'Unconfirmed',coordinate_source:null},
  {id:'d',latitude:91,longitude:0,status:'Eligible',coordinate_source:null},
]
describe('audience evidence',()=>{
  it('separates unknown source from missing or unusable coordinates',()=>{
    expect(healthCohort(records,'unknown').map(c=>c.id)).toEqual(['b'])
    expect(healthCohort(records,'missing').map(c=>c.id)).toEqual(['c','d'])
    expect(coordinateLabel(records[0])).toBe('IP-derived estimate')
    expect(coordinateLabel(records[2])).toBe('Not recorded')
  })
  it('keeps eligibility separate from geographic coverage',()=>{
    expect(healthCohort(records,'eligible').map(c=>c.id)).toEqual(['a','d'])
    expect(healthCohort(records,'unsubscribed').map(c=>c.id)).toEqual(['b'])
  })
})
