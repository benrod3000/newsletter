import { describe, expect, it } from 'vitest'
import { chunkCsv, prepareCsv } from './chunkCsv'

describe('CSV upload chunking', () => {
  it('keeps multiline records and repeats the header', () => {
    const result = chunkCsv('\uFEFFemail,name\r\na@example.com,"A\r\nB"\r\nb@example.com,"C ""D"""', 1)
    expect(result).toEqual({ rows: 2, chunks: ['email,name\na@example.com,"A\r\nB"', 'email,name\nb@example.com,"C ""D"""'] })
  })
  it('splits a large file without losing records', () => {
    const rows = Array.from({ length: 10001 }, (_, i) => 'person' + i + '@example.com')
    const result = chunkCsv(['email', ...rows].join('\n'))
    expect(result.rows).toBe(rows.length)
    expect(result.chunks.map(c => c.split('\n').length - 1)).toEqual([5000, 5000, 1])
    expect(result.chunks.flatMap(c => c.split('\n').slice(1))).toEqual(rows)
  })
  it('respects encoded JSON size for multibyte text', () => {
    const row = 'a@example.com,' + 'é'.repeat(100)
    const result = chunkCsv(['email,name', row, row, row].join('\n'), 5000, 600)
    expect(result.chunks.length).toBeGreaterThan(1)
    for (const csv of result.chunks) {
      expect(new TextEncoder().encode(JSON.stringify({ csv, confirmed: true, consent_confirmed: true })).length).toBeLessThanOrEqual(600)
    }
  })
  it('rejects a single oversized record before uploading', () => {
    expect(() => chunkCsv('email,name\na@example.com,' + 'x'.repeat(1000), 5000, 500)).toThrow(/too large/)
  })
  it.each(['email,name\na@example.com,"open', 'email,name\na@example.com,"closed"junk', 'email'])('rejects invalid input %s', csv => {
    expect(() => chunkCsv(csv)).toThrow()
  })
})

describe('CSV preview', () => {
  it('keeps quoted records intact and counts repeats across batches', () => {
    const header = 'first name,"Email",city'
    const row = '"A, ""B""\nC",Fan@example.org,LA'
    const preview = prepareCsv(['\uFEFF'+header,row,'Bad,missing,LA','New,fan@example.org,LA'].join('\r\n'), 1)
    expect(preview).toMatchObject({ unique: 1, invalid: 1, invalidRows: [3], duplicates: 1, ignored: [], rows: 2 })
    expect(preview.chunks).toEqual([header+'\n'+row, header+'\nNew,fan@example.org,LA'])
  })

  it('recognizes extra permission columns from a contact export', () => {
    const csv = 'email,consent_email_marketing,status,created_at\nfan@example.org,false,suppressed,2026-12-01'
    expect(prepareCsv(csv).ignored).toEqual(['consent_email_marketing','status','created_at'])
  })

  it.each(['name\nA', 'email,Email\na@example.org,b@example.org', 'email\nbad', 'email\n"open', 'email\na@example.org,extra'])('blocks unusable input %s', csv => {
    expect(prepareCsv(csv).error).toBeTruthy()
  })

  it('keeps plus addresses separate and tolerates blank records', () => {
    const preview = prepareCsv('email\n\nfan@example.org\nfan+la@example.org\n')
    expect(preview).toMatchObject({ unique: 2, invalid: 0, duplicates: 0 })
    expect(prepareCsv('')).toBeNull()
  })
})

describe('import row hints', () => {
  it('matches spreadsheet records even across blank rows, multiline fields and upload batches', () => {
    const preview = prepareCsv('email,status,city\r\n\r\nFan@example.com,active,"Los\nAngeles"\r\nbad,active,LA\r\nfan@example.com,unsubscribed,LA', 1)
    expect(preview).toMatchObject({unique:1, invalidRows:[4], duplicateRows:[[3,5]], restrictionRows:[5], restrictedPairs:[[3,5]], ignored:['status']})
    expect(preview.chunks).toHaveLength(2)
  })
  it.each([['subscription status','opted-out'], ['consent_email_marketing','false'], ['suppressed','1'], ['status','bounced']])('spots a restriction in %s before a duplicate', (header, value) => {
    const r = prepareCsv('email,'+header+'\na@example.org,'+value+'\nA@example.org,\nA@example.org,')
    expect(r).toMatchObject({restricted:1,restrictionRows:[2],restrictedPairs:[[2,3]],ignored:[header]})
  })
  it('bounds hints, keeps totals and ignores words in profile fields', () => {
    const r = prepareCsv('email,city\n'+'a@example.org,blocked\n'.repeat(8))
    expect(r).toMatchObject({duplicates:7,duplicateRows:[[2,3],[2,4],[2,5]],restricted:0,ignored:[]})
  })
})

describe('city labels in the uploaded file', () => {
  it('counts each address once across batches and skips conflicts and invalid addresses', () => {
    const csv = ['email,city,region,country','a@x.org,Los Angeles,CA,US','A@x.org,los  angeles,ca,us',
      'b@x.org,Los Angeles,CA,US','c@x.org,Portland,OR,US','c@x.org,Portland,ME,US',
      'c@x.org,Portland,OR,US','bad,Portland,OR,US','d@x.org,,,'].join('\n')
    const result = prepareCsv(csv, 1)
    expect(result.cities).toEqual({total:4,labeled:2,conflicts:1,top:[{label:'Los Angeles, CA, US',count:2}]})
    expect(result.chunks).toHaveLength(7)
  })
  it('keeps regions distinct and limits tied results to three in alphabetical order', () => {
    const csv = 'city,region,email\nPortland,OR,a@x.org\nPortland,ME,b@x.org\nVista,CA,c@x.org\nCarlsbad,CA,d@x.org'
    expect(prepareCsv(csv).cities.top.map(x => x.label)).toEqual(['Carlsbad, CA','Portland, ME','Portland, OR'])
  })
  it('does not use an address or a postal code as a city when the city is missing', () => {
    expect(prepareCsv('email,postal_code\na@x.org,90012').cities).toBeNull()
    expect(prepareCsv('email,city\na@x.org,private@x.org').cities.top).toEqual([])
  })
})
