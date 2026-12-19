import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import BrandOnboarding from './BrandOnboarding'
const get=vi.hoisted(()=>vi.fn())
vi.mock('../lib/api',()=>({brandingAPI:{get}}))
afterEach(()=>{cleanup();get.mockReset()})
function mount(owner=true) {
  return render(<MemoryRouter><BrandOnboarding workspaceId="a" name="Westbound" owner={owner}/></MemoryRouter>)
}
it('uses one headline and saved styling across non-submitting samples',async()=>{
  get.mockResolvedValueOnce({data:{data:{sender_name:'Studio',logo_url:'https://example.invalid/logo.png',
    brand_colors:{primary:'#123456',secondary:'#fffaf0',appearance:{font:'serif',radius:10}}}}})
  const {container}=mount()
  const title=await screen.findByLabelText('Try a headline')
  expect(screen.getAllByText('News from Studio')).toHaveLength(3)
  expect(container.querySelector('img')).toBeNull()
  fireEvent.click(screen.getByLabelText('Preview workspace logo'))
  expect(screen.getAllByAltText('Studio')).toHaveLength(2)
  fireEvent.change(title,{target:{value:'Friday in Los Angeles'}})
  const samples=screen.getAllByText('Friday in Los Angeles')
  expect(samples).toHaveLength(3)
  expect(samples[0].style.fontFamily).toBe('serif')
  const buttons=container.querySelectorAll('button[type=submit]')
  expect(buttons).toHaveLength(2)
  buttons.forEach(button=>expect(button).toBeDisabled())
  expect(screen.getByText('Edit branding')).toHaveAttribute('href','/dashboard/settings')
  fireEvent.click(screen.getByText('Hide previews'))
  fireEvent.click(screen.getByText('Show brand previews'))
  expect(screen.getByLabelText('Try a headline')).toHaveValue('Friday in Los Angeles')
  expect(get).toHaveBeenCalledTimes(1)
})
it('recovers from load failure and labels fallback colors for editors',async()=>{
  get.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({data:{data:{brand_colors:null}}})
  mount(false)
  fireEvent.click(await screen.findByText('Retry previews'))
  await screen.findByText(/Using sample colors/)
  expect(screen.queryByText('Edit branding')).toBeNull()
  expect(screen.getAllByText('News from Westbound')).toHaveLength(3)
})
