import { expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ImportSiteColors } from './BrandProfile'
vi.mock('../lib/api',()=>({brandingAPI:{}}))

it('only applies a complete color pair after explicit review',()=>{
  const onApply=vi.fn()
  render(<ImportSiteColors onApply={onApply}/>)
  fireEvent.click(screen.getByText('Import site colors'))
  const input=screen.getByLabelText('Button and background colors')
  for (const value of ['#ffffff','red blue','#ffffff #000000 extra']) {
    fireEvent.change(input,{target:{value}})
    expect(screen.queryByText('Use these colors')).toBeNull()
  }
  fireEvent.change(input,{target:{value:'#123456 #fffaf0'}})
  expect(screen.getByText('Next stop, Los Angeles')).toBeTruthy()
  expect(onApply).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('Use these colors'))
  expect(onApply).toHaveBeenCalledWith({primary:'#123456',secondary:'#fffaf0'})
  expect(screen.getByText(/Save Branding/)).toBeTruthy()
  cleanup()
})

it('opens a link as a disposable preview without applying changes',()=>{
  const onApply=vi.fn()
  window.history.replaceState(null,'','/dashboard/settings?test=1#brand-colors=123456-fffaf0')
  render(<ImportSiteColors onApply={onApply}/>)
  expect(screen.getByText('Import site colors').closest('details')?.open).toBe(true)
  expect(screen.getByLabelText('Button and background colors')).toHaveValue('#123456 #fffaf0')
  expect(window.location.hash).toBe('')
  expect(window.location.search).toBe('?test=1')
  fireEvent.click(screen.getByText('Clear preview'))
  expect(screen.queryByText('Use these colors')).toBeNull()
  expect(onApply).not.toHaveBeenCalled()
  cleanup()
  window.history.replaceState(null,'','/')
})
it('ignores unexpected link fields',()=>{
  window.history.replaceState(null,'','/#brand-colors=123456-fffaf0&save=true')
  render(<ImportSiteColors onApply={vi.fn()}/>)
  expect(screen.queryByText('Use these colors')).toBeNull()
  expect(window.location.hash).toContain('save=true')
  cleanup()
  window.history.replaceState(null,'','/')
})
