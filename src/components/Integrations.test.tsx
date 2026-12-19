import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Integrations from './Integrations'
const api=vi.hoisted(()=>({list:vi.fn(),placement:vi.fn()}))
vi.mock('../lib/api',()=>({widgetsAPI:api}))
vi.mock('./FormInstall',()=>({default:()=> <div>Embed tools</div>}))
afterEach(()=>{cleanup();vi.resetAllMocks()})
function mount(){
  render(<MemoryRouter><Integrations workspaceId="west" editBrand={vi.fn()}/></MemoryRouter>)
}
it('keeps the active site when a pending replacement is cancelled',async()=>{
  api.list.mockResolvedValue({data:{widgets:[{id:'a',name:'Tours'}]}})
  api.placement.mockResolvedValueOnce({data:{status:'ready',data:{origin:'https://old.invalid',enabled:true},
    pending:{origin:'https://new.invalid',value:'challenge',name:'_veloce',expires:Date.now()+50000}}})
    .mockResolvedValueOnce({data:{status:'cancelled'}})
  mount()
  fireEvent.click(await screen.findByText(/Approved · https/))
  expect(screen.getByText(/Pending verification ·/)).toBeTruthy()
  expect(screen.queryByText('Embed tools')).toBeNull()
  fireEvent.click(screen.getByText('Cancel pending verification'))
  await screen.findByText(/Pending verification cancelled/)
  expect(api.placement).toHaveBeenLastCalledWith('west','a','cancel','https://new.invalid','challenge')
  expect(screen.getByText(/Approved · https/)).toBeTruthy()
})
it('loads only visible forms and distinguishes disabled verification',async()=>{
  api.list.mockResolvedValue({data:{widgets:Array.from({length:6},(_,id)=>({id:String(id),name:'Form '+id}))}})
  api.placement.mockResolvedValue({data:{status:'disabled'}})
  mount()
  await screen.findAllByText('Site verification is disabled.')
  expect(api.placement).toHaveBeenCalledTimes(5)
  fireEvent.click(screen.getByText('Next'))
  await screen.findByText('Form 5')
  fireEvent.change(screen.getByLabelText('Find a form'),{target:{value:'form 1'}})
  await screen.findByText('Form 1')
  expect(screen.queryByText('Form 5')).toBeNull()
})
it('does not show failed requests as empty or unapproved',async()=>{
  api.list.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({data:{widgets:[{id:'a',name:'Tours'}]}})
  api.placement.mockRejectedValueOnce(new Error()).mockResolvedValueOnce({data:{status:'ready',data:null}})
  mount()
  await screen.findByRole('alert')
  fireEvent.click(screen.getByText('Refresh approvals'))
  fireEvent.click(await screen.findByText('Retry'))
  await screen.findByText('No approved site')
})
