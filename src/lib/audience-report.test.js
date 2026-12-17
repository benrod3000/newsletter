import {describe,it,expect,vi} from 'vitest'
import {buildAudienceReport,renderPrintReport} from './audience-report'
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
