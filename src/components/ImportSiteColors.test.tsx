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
