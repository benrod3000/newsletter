import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { BrandPreset, BrandPreview } from './BrandProfile'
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
