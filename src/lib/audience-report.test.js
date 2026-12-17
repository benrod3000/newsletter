import {describe,it,expect,vi} from 'vitest'
import {buildAudienceReport,buildCapturePrintReport,buildMarketPrintReport,renderPrintReport} from './audience-report'
const data={period:{days:7,start:'2026-12-09T00:00:00Z',end:'2026-12-16T00:00:00Z',truncated:false},total_subscribers:10,reachable_email_subscribers:8,located_subscribers:9,new_subscribers:0,campaigns_sent:0,email_messages_sent:0,recorded_unique_opens:0,recorded_unique_clicks:0,avg_open_rate:0,avg_click_rate:0,private_email:'private@example.invalid'}
describe('printable audience evidence',()=>{
  it('keeps current coverage separate from the period and missing rates distinct from zero',()=>{
    const r=buildAudienceReport(data,7)
    expect(r.audience[1]).toMatchObject({value:'8',detail:'80.0% of current contacts.'})
    expect(r.activity.find(m=>m.label==='New contact records').value).toBe('0')
    expect(r.activity.find(m=>m.label==='Recorded open rate').value).toBe('Not measured')
    expect(JSON.stringify(r)).not.toContain('private@example.invalid')
    expect(()=>buildAudienceReport(data,30)).toThrow()
    expect(()=>buildAudienceReport({...data,period:{...data.period,truncated:true}},7)).toThrow()
  })
  it('creates text-only title nodes and explicit print control',()=>{
    const doc=document.implementation.createHTMLDocument()
    const print=vi.fn()
    renderPrintReport(doc,buildAudienceReport(data,7,'<img src=x onerror=alert(1)>'),print)
    expect(doc.querySelector('h1').textContent).toBe('<img src=x onerror=alert(1)>')
    expect(doc.querySelector('img')).toBeNull()
    expect(doc.querySelector('script')).toBeNull()
    expect(doc.querySelector('link')).toBeNull()
    doc.querySelector('button').click()
    expect(print).toHaveBeenCalledOnce()
  })
})

describe('additional printable evidence',()=>{
  it('keeps capture activity measured zero separate from missing data',()=>{
    const r=buildAudienceReport({...data,lead_magnet:{submissions:0}},7)
    expect(r.extraSections[0].metrics.map(m=>m.value)).toEqual(['0','Not measured'])
  })
  it('validates capture evidence and omits identifiers and raw fields',()=>{
    const r={widget_id:'w',period:data.period,submission_rows:3,distinct_linked_contacts:2,unlinked_submission_rows:1,current_email_eligible:1,current_contacts_with_coordinates:2,submission_coordinate_pairs:2,location_sources:{ip_estimate:2,browser_reported:0,disabled:0,unavailable:1,unknown:0},raw_ip:'192.0.2.1'}
    const report=buildCapturePrintReport(r,'w',7,'Example form')
    expect(report.sections[1].metrics[1].value).toBe('1')
    expect(JSON.stringify(report)).not.toContain('192.0.2.1')
    expect(()=>buildCapturePrintReport(r,'another',7)).toThrow()
    const doc=document.implementation.createHTMLDocument()
    renderPrintReport(doc,report,vi.fn())
    expect(doc.body.textContent).toContain('Recorded submission location sources')
  })
  it('uses deduplicated totals rather than summing market matches',()=>{
    const result={areas:[{matched:5,email_eligible:4},{matched:4,email_eligible:3}],unique_matched:7,unique_email_eligible:5,overlapping_email_eligible:2,repeated_email_matches:2,coordinate_source:'all'}
    const r=buildMarketPrintReport(result,[{city:'San Diego',radius:20,lat:32.7,lng:-117.1},{city:'Carlsbad',radius:15}],data.period.end)
    expect(r.sections[0].metrics[1].value).toBe('5')
    expect(r.sections[1].metrics.map(m=>m.value)).toEqual(['4','3'])
    expect(JSON.stringify(r)).not.toContain('-117.1')
  })
})
