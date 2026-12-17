import {describe,it,expect} from 'vitest'
import {buildMediaKit,shareableCount} from './media-kit'
const overview={period:{days:30,start:'2026-11-16T00:00:00Z',end:'2026-12-16T00:00:00Z',truncated:false},total_subscribers:109,reachable_email_subscribers:87,located_subscribers:98,new_subscribers:19,email_messages_sent:0,lead_magnet:{submissions:31},private_email:'private@example.invalid'}
const args={overview,days:30,subject:'Example',purpose:'booking'}
describe('external audience media kit',()=>{
  it('rounds down and withholds small counts without confusing unavailable data',()=>{
    expect([0,19,20,29,109,null].map(shareableCount)).toEqual(['Not disclosed','Not disclosed','20+','20+','100+','Not measured'])
    const report=buildMediaKit(args)
    expect(report.sections[0].metrics.map(m=>m.value)).toEqual(['100+','80+','90+'])
    expect(JSON.stringify(report)).not.toContain('private@example.invalid')
    expect(()=>buildMediaKit({...args,days:7})).toThrow()
    expect(()=>buildMediaKit({...args,subject:' '})).toThrow()
  })
  it('omits small or narrow market labels and exact coordinates',()=>{
    const market={measuredAt:overview.period.end,result:{coordinate_source:'all',areas:[{matched:60,email_eligible:43},{matched:19,email_eligible:18},{matched:50,email_eligible:40}]},locations:[{city:'San Diego',radius:15,lat:32.7,lng:-117.1},{city:'Small town',radius:20},{city:'Narrow area',radius:1}]}
    const report=buildMediaKit({...args,market})
    expect(report.sections[2].metrics).toHaveLength(1)
    expect(report.sections[2].metrics[0].value).toBe('40+')
    const json=JSON.stringify(report)
    for(const forbidden of ['Small town','Narrow area','-117.1'])expect(json).not.toContain(forbidden)
    expect(json).toContain('may overlap')
  })
})
