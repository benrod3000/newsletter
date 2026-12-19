import {stagePreview} from '../../lib/preview-draft'
import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest'
import {render,screen,fireEvent,waitFor,within,cleanup} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import CampaignsPage from './Campaigns'
const m=vi.hoisted(()=>({list:vi.fn(),update:vi.fn(),create:vi.fn(),unschedule:vi.fn(),toast:vi.fn()}))
vi.mock('../../stores/authStore',()=>({useAuthStore:()=>({workspaceId:'workspace',role:'owner',email:'test@example.invalid'})}))
vi.mock('../../lib/api',()=>({campaignsAPI:{list:m.list,update:m.update,create:m.create,unschedule:m.unschedule},listsAPI:{list:async()=>({data:{lists:[]}})},getAuthToken:()=>''}))
vi.mock('../../components/Toast',()=>({useToast:()=>({addToast:m.toast})}))
vi.mock('../../components/useCommandAction',()=>({useCommandAction:()=>({action:null,consume:()=>{}})}))
vi.mock('../../components/EmailEditor',()=>({default:({readOnly,onSave})=><button disabled={readOnly} onClick={onSave}>Save Draft</button>}))
const sent={id:'sent',title:'Past broadcast',subject:'Past subject',status:'sent',audience:'confirmed',editor_html:'<p>Past</p>'}
const scheduled={id:'scheduled',title:'Upcoming broadcast',subject:'Upcoming subject',status:'scheduled',audience:'confirmed',scheduled_for:'2027-01-01T10:00:00Z'}
beforeEach(()=>{vi.resetAllMocks();m.list.mockResolvedValue({data:{campaigns:[sent,scheduled]}});m.create.mockResolvedValue({data:{campaign:{id:'new-id',status:'draft'}}});m.update.mockResolvedValue({data:{status:'draft'}})})
afterEach(cleanup)
function page(){render(<MemoryRouter><CampaignsPage/></MemoryRouter>)}
describe('broadcast draft workflow',()=>{
  it('does not offer draft editing or sending on a sent broadcast',async()=>{
    page()
    fireEvent.click(await screen.findByRole('button',{name:'View'}))
    expect(screen.getByLabelText('Subject Line')).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Audience')).toBeDisabled()
    expect(await screen.findByRole('button',{name:'Save Draft'})).toBeDisabled()
    expect(screen.queryByRole('button',{name:'Review & send'})).not.toBeInTheDocument()
    expect(m.update).not.toHaveBeenCalled()
  })
  it('requires explicit confirmation before returning a scheduled broadcast to draft',async()=>{
    m.unschedule.mockResolvedValue({data:{status:'draft'}})
    page()
    fireEvent.click(await screen.findByRole('button',{name:'Return to draft'}))
    expect(m.unschedule).not.toHaveBeenCalled()
    fireEvent.click(within(screen.getByRole('dialog',{name:'Return to draft?'})).getByRole('button',{name:'Return to draft'}))
    await waitFor(()=>expect(m.unschedule).toHaveBeenCalledWith('workspace','scheduled'))
    await waitFor(()=>expect(m.toast).toHaveBeenCalledWith('Schedule canceled. Broadcast returned to draft.','success'))
  })
  it('keeps a newly persisted draft editable',async()=>{
    page()
    fireEvent.click(screen.getByRole('button',{name:'New broadcast'}))
    fireEvent.change(screen.getByLabelText('Subject Line'),{target:{value:'My draft'}})
    fireEvent.click(await screen.findByRole('button',{name:'Save Draft'}))
    await waitFor(()=>expect(m.update).toHaveBeenCalledWith('workspace','new-id',expect.objectContaining({subject:'My draft'})))
    await waitFor(()=>expect(screen.getByRole('button',{name:'Save Draft'})).toBeEnabled())
    expect(screen.getByLabelText('Subject Line')).not.toHaveAttribute('readonly')
  })
})

it('keeps a preview unsaved until Save Draft and escapes headline text',async()=>{
  const state=stagePreview({workspaceId:'workspace',kind:'newsletter',title:'LA <Friday>',brand:'West',
    logo:'https://example.invalid/logo.png',theme:{primary_color:'#123456',bg_color:'#ffffff',text_color:'#000000'}})
  render(<MemoryRouter initialEntries={[{pathname:'/dashboard/campaigns',state}]}><CampaignsPage/></MemoryRouter>)
  expect(await screen.findByLabelText('Subject Line')).toHaveValue('LA <Friday>')
  expect(m.create).not.toHaveBeenCalled()
  fireEvent.click(await screen.findByRole('button',{name:'Save Draft'}))
  await waitFor(()=>expect(m.update).toHaveBeenCalled())
  const payload=JSON.stringify(m.update.mock.calls[0])
  expect(payload).toContain('LA &lt;Friday&gt;')
  expect(payload).toContain('logo.png')
  expect(payload).not.toContain('Read more')
})
