import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { parseCsv, detectColumns, analyzeAudience, discoveryReport } from '../../public/audience-discovery-core'

describe('private CSV analysis', () => {
  it('handles BOM, CRLF, escaped quotes, embedded newlines and zero coordinates', () => {
    const parsed=parseCsv('\uFEFFEmail,City,Latitude,Longitude,Status,Notes\r\nA@example.com,"Austin",0,0,subscribed,"line 1\nline ""2"""\r\n')
    expect(parsed.rows[0][5]).toBe('line 1\nline "2"')
    const report=analyzeAudience(parsed)
    expect(report.total).toBe(1)
    expect(report.located).toBe(1)
    expect(report.statuses.positive).toBe(1)
  })
  it('counts duplicate addresses once and never upgrades conflicting status evidence', () => {
    const parsed=parseCsv('email,status,city,lat,lng,coordinate_source\nA@example.com,subscribed,Austin,30,-97,ip_estimate\na@example.com,unsubscribed,Dallas,32,-96,browser_reported\nb@example.com,pending,Austin,0,0,browser_reported\n,active,Austin,30,-97,ip_estimate\nbad,active,Austin,30,-97,ip_estimate')
    const report=analyzeAudience(parsed)
    expect(report).toMatchObject({rows:5,total:2,duplicates:1,missingEmail:1,invalid:1,located:1,knownSource:1,cityCoverage:1,statuses:{positive:0,negative:0,pending:1,unknown:0,conflict:1}})
    expect(report.markets).toEqual([])
    expect(discoveryReport(report)).not.toMatch(/@example\.com|Austin|Dallas/)
  })
  it('rejects malformed files, invalid row widths, and ambiguous auto-mapping', () => {
    expect(()=>parseCsv('email,city\n"broken,Austin')).toThrow()
    expect(()=>parseCsv('email,city\na@example.com')).toThrow()
    expect(()=>parseCsv('email,city\na@example.com,"Austin"x')).toThrow()
    expect(detectColumns(['email','Email Address']).email).toBe(-1)
    expect(()=>analyzeAudience(parseCsv('other\nvalue'))).toThrow('Select an email column')
  })
  it('only displays market groups with three or more distinct addresses and excludes arbitrary markup', () => {
    const p=parseCsv('email,city\na@example.com,Austin\nb@example.com,austin\nc@example.com,Austin\nc@example.com,Austin\nd@example.com,<script>\ne@example.com,Dallas')
    expect(analyzeAudience(p).markets).toEqual([{label:'Austin',count:3}])
  })
  it('does not interpret status-free data as permission', () => {
    const r=analyzeAudience(parseCsv('email,city\na@example.com,Austin'))
    expect(r.statuses.positive).toBe(0)
    expect(r.statuses.unknown).toBe(1)
  })
  it('keeps the static entry point separate from application telemetry and blocks outbound connections', () => {
    const html=readFileSync('public/audience-discovery.html','utf8')
    const script=readFileSync('public/audience-discovery.js','utf8')
    const core=readFileSync('public/audience-discovery-core.js','utf8')
    expect(html).toContain("connect-src 'none'")
    expect(html).toContain("form-action 'none'")
    expect(html).not.toMatch(/<script[^>]+(?:https:|\/src\/main)/i)
    expect(script+core).not.toMatch(/\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|Sentry)\b/)
    expect(script+core).not.toMatch(/innerHTML|insertAdjacentHTML/)
  })
})
