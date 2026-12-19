import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { BrandPreferences, BrandPreset, BrandPreview } from './BrandProfile'
import { brandTheme } from '../lib/brand-profile'

const get=vi.hoisted(()=>vi.fn())
vi.mock('../lib/api',()=>({brandingAPI:{get}}))
afterEach(()=>{cleanup();get.mockReset()})
const colors={primary:'#fff',secondary:'#111111'}
it('chooses readable text separately and rejects malformed colors',()=>{
  expect(brandTheme(colors)).toMatchObject({primary_color:'#ffffff',button_text_color:'#000000',text_color:'#ffffff'})
  expect(brandTheme({...colors,primary:'transparent'})).toBeNull()
  expect(brandTheme({})).toBeNull()
})
it('previews both formats without fetching or submitting',()=>{
  render(<BrandPreview colors={colors}/>)
  expect(screen.getByText('Next stop, Los Angeles')).toBeTruthy()
  expect(screen.getByText('Get show alerts')).toBeTruthy()
  expect(screen.queryByRole('button')).toBeNull()
  expect(get).not.toHaveBeenCalled()
})
it('requires explicit application after preview and recovers from load errors',async()=>{
  const apply=vi.fn()
  get.mockRejectedValueOnce(new Error()).mockResolvedValue({data:{data:{brand_colors:colors}}})
  render(<BrandPreset workspaceId="west" apply={apply}/>)
  const preview=()=>fireEvent.click(screen.getByText('Preview workspace colors'))
  preview()
  await screen.findByText(/Could not load brand colors/)
  preview()
  fireEvent.click(await screen.findByText('Dismiss preview'))
  expect(apply).not.toHaveBeenCalled()
  preview()
  fireEvent.click(await screen.findByText('Apply brand colors'))
  expect(get).toHaveBeenCalledWith('west')
  expect(apply).toHaveBeenCalledWith(brandTheme(colors))
  expect(apply).toHaveBeenCalledTimes(1)
})

it('ignores absent or malformed preferences and allows owners to reset',()=>{
  const change=vi.fn()
  for (const appearance of [null,{font:'url(test)',radius:1},{font:'serif',radius:33}]) {
    expect(brandTheme({...colors,appearance})).toEqual(brandTheme(colors))
  }
  const {rerender}=render(<BrandPreferences colors={colors} change={change}/>)
  expect(change).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('checkbox'))
  expect(change).toHaveBeenCalledWith({font:'sans-serif',radius:0})
  rerender(<BrandPreferences colors={{...colors,appearance:{font:'serif',radius:8}}} change={change}/>)
  fireEvent.change(screen.getByRole('slider'),{target:{value:'16'}})
  expect(change).toHaveBeenCalledWith({font:'serif',radius:16})
  fireEvent.click(screen.getByRole('checkbox'))
  expect(change).toHaveBeenLastCalledWith(null)
})
it('restores the saved appearance from workspace branding for explicit application',async()=>{
  const appearance={font:'monospace',radius:12}
  get.mockResolvedValueOnce({data:{data:{brand_colors:{...colors,appearance}}}})
  const apply=vi.fn()
  render(<BrandPreset workspaceId="west" apply={apply}/>)
  fireEvent.click(screen.getByText('Preview workspace colors'))
  fireEvent.click(await screen.findByText('Apply brand style'))
  expect(apply).toHaveBeenCalledWith(expect.objectContaining({appearance}))
})
