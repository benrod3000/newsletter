import { describe, expect, it } from 'vitest'
import { chunkCsv } from './chunkCsv'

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
