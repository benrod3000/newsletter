import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import LogoSuggestion from './LogoSuggestion'

const placement=vi.hoisted(()=>vi.fn())
vi.mock('../lib/api',()=>({widgetsAPI:{placement}}))
afterEach(()=>{cleanup();placement.mockReset();window.history.replaceState(null,'','/')})
function mount(url:string) {
  window.history.replaceState(null,'','/#brand-logo=form&image='+encodeURIComponent(url))
  placement.mockResolvedValue({data:{status:'ready',data:{enabled:true,origin:'https://site.invalid'}}})
  const apply=vi.fn()
  render(<LogoSuggestion workspaceId="west" apply={apply}/>)
  return apply
}
it('requires site approval, manual loading and explicit application',async()=>{
  const url='https://site.invalid/logo.svg'
  const apply=mount(url)
  const load=await screen.findByText('Load logo preview')
  expect(placement).toHaveBeenCalledWith('west','form','status')
  expect(screen.queryByRole('img')).toBeNull()
  fireEvent.click(load)
  fireEvent.error(screen.getByRole('img'))
  expect(screen.queryByText('Use this logo')).toBeNull()
  fireEvent.click(screen.getByText('Load logo preview'))
  fireEvent.load(screen.getByRole('img'))
  expect(apply).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('Use this logo'))
  expect(apply).toHaveBeenCalledWith(url)
})
it('blocks another origin',async()=>{
  mount('https://other.invalid/logo.png')
  await screen.findByText(/Could not confirm/)
  expect(screen.queryByText('Load logo preview')).toBeNull()
})
it.each(['http://site.invalid/logo.png','https://site.invalid/logo.png?key=1','https://site.invalid/logo.html'])('ignores invalid links %s',url=>{
  mount(url)
  expect(placement).not.toHaveBeenCalled()
  expect(screen.queryByRole('img')).toBeNull()
})
