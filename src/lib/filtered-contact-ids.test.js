import { describe, it, expect, vi } from 'vitest'
import { collectMatchingContactIds, validateContactPage } from './filtered-contact-ids'
const rows = (start, count) => Array.from({length:count}, (_, i) => ({id: String(start+i)}))
describe('exact contact selection', () => {
  it('enumerates all pages with a short final page', async () => {
    const load = vi.fn(async offset => ({total:1001, subscribers:rows(offset, Math.min(1000,1001-offset))}))
    expect(await collectMatchingContactIds(1001,load)).toEqual(rows(0,1001).map(r=>r.id))
    expect(load).toHaveBeenCalledTimes(2)
  })
  it('refuses over-cap selections before reading', async () => {
    const load = vi.fn()
    await expect(collectMatchingContactIds(25001,load)).rejects.toThrow()
    expect(load).not.toHaveBeenCalled()
  })
  it('refuses a changed total even when the first page is full', async () => {
    await expect(collectMatchingContactIds(1001,async()=>({total:1002,subscribers:rows(0,1000)}))).rejects.toThrow()
  })
  it('refuses duplicate identifiers across pages', async () => {
    await expect(collectMatchingContactIds(1001,async offset=>({total:1001,subscribers:rows(0,offset?1:1000)}))).rejects.toThrow()
  })
  it.each([{subscribers:[]},{total:2,subscribers:[{id:'a'}]},{total:1,subscribers:[{}]},{total:2,subscribers:[{id:'a'},{id:'a'}]}])('rejects incomplete page %j', data => {
    expect(()=>validateContactPage(data,0,25)).toThrow()
  })
  it('accepts a genuine empty page beyond the end', () => {
    expect(()=>validateContactPage({total:2,subscribers:[]},25,25)).not.toThrow()
  })
})
