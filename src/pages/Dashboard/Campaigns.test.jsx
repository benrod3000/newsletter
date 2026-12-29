import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest'
import {render,screen,fireEvent,waitFor,within,cleanup} from '@testing-library/react'
import ListDraftAction from '../../components/ListDraftAction'
import {MemoryRouter, Route, Routes} from 'react-router-dom'
import CampaignsPage from './Campaigns'
const m=vi.hoisted(()=>({lists:vi.fn(),list:vi.fn(),update:vi.fn(),create:vi.fn(),unschedule:vi.fn(),toast:vi.fn()}))
vi.mock('../../stores/authStore',()=>({useAuthStore:()=>({workspaceId:'workspace',email:'test@example.invalid',role:'editor'})}))
vi.mock('../../lib/api',()=>({campaignsAPI:{list:m.list,update:m.update,create:m.create,unschedule:m.unschedule},listsAPI:{list:m.lists},getAuthToken:()=>''}))
vi.mock('../../components/Toast',()=>({useToast:()=>({addToast:m.toast})}))
vi.mock('../../components/useCommandAction',()=>({useCommandAction:()=>({action:null,consume:()=>{}})}))
vi.mock('../../components/EmailEditor',()=>({default:({readOnly,onSave})=><button disabled={readOnly} onClick={onSave}>Save Draft</button>}))
const sent={id:'sent',title:'Past broadcast',subject:'Past subject',status:'sent',audience:'confirmed',editor_html:'<p>Past</p>'}
const scheduled={id:'scheduled',title:'Upcoming broadcast',subject:'Upcoming subject',status:'scheduled',audience:'confirmed',scheduled_for:'2027-01-01T10:00:00Z'}
beforeEach(()=>{vi.resetAllMocks();m.lists.mockResolvedValue({data:{lists:[]}});m.list.mockResolvedValue({data:{campaigns:[sent,scheduled]}});m.create.mockResolvedValue({data:{id:'new-id',status:'draft'}});m.update.mockResolvedValue({data:{status:'draft'}})})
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
    await waitFor(()=>expect(m.create).toHaveBeenCalledWith('workspace',{title:'My draft',subject:'My draft',audience:'confirmed',editor_html:''}))
    await waitFor(()=>expect(m.toast).toHaveBeenCalledWith('Draft saved','success'))
    expect(m.update).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Subject Line'),{target:{value:'Revised'}})
    fireEvent.click(screen.getByRole('button',{name:'Save Draft'}))
    await waitFor(()=>expect(m.update).toHaveBeenCalledWith('workspace','new-id',expect.objectContaining({subject:'Revised'})))
    expect(m.create).toHaveBeenCalledTimes(1)
    await waitFor(()=>expect(screen.getByRole('button',{name:'Save Draft'})).toBeEnabled())
    expect(screen.getByLabelText('Subject Line')).not.toHaveAttribute('readonly')
  })
})

const localList = { id:'bc51a581-837b-4236-b9a8-21bd54a7174a', name:'Los Angeles', workspace_id:'workspace' }

function fromContacts(workspaceId = 'workspace') {
  render(<MemoryRouter initialEntries={['/dashboard/subscribers']}>
    <Routes>
      <Route path="/dashboard/subscribers" element={<ListDraftAction workspaceId={workspaceId} list={{...localList,added:265}} />} />
      <Route path="/dashboard/campaigns" element={<CampaignsPage />} />
    </Routes>
  </MemoryRouter>)
  fireEvent.click(screen.getByRole('button',{name:'Write a broadcast'}))
}

describe('starting a broadcast from a saved audience', () => {
  it('keeps the selected list through the first save without creating a draft on arrival', async () => {
    m.lists.mockResolvedValue({data:{lists:[localList]}})
    fromContacts()
    const audience = 'list:' + localList.id
    expect(await screen.findByLabelText('Audience')).toHaveValue(audience)
    expect(m.create).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Subject Line'),{target:{value:'LA show'}})
    fireEvent.click(await screen.findByRole('button',{name:'Save Draft'}))
    await waitFor(()=>expect(m.create).toHaveBeenCalledWith('workspace',expect.objectContaining({audience})))
    await waitFor(()=>expect(screen.getByRole('button',{name:'Save Draft'})).toBeEnabled())
    expect(screen.getByLabelText('Audience')).toHaveValue(audience)
  })
  it('can retry a failed lookup without showing a default audience', async () => {
    m.lists.mockRejectedValueOnce(new Error('Offline')).mockResolvedValue({data:{lists:[localList]}})
    fromContacts()
    expect(await screen.findByRole('alert')).toHaveTextContent('No broadcast was started')
    expect(screen.queryByLabelText('Audience')).toBeNull()
    fireEvent.click(screen.getByRole('button',{name:'Try again'}))
    expect(await screen.findByLabelText('Audience')).toHaveValue('list:'+localList.id)
    expect(m.create).not.toHaveBeenCalled()
  })
  it('stops if the saved list no longer exists', async () => {
    fromContacts()
    await screen.findByRole('alert')
    expect(screen.queryByLabelText('Audience')).toBeNull()
    expect(m.create).not.toHaveBeenCalled()
  })
  it('rejects a shortcut from another workspace before fetching', async () => {
    fromContacts('other')
    await screen.findByRole('alert')
    expect(m.lists).not.toHaveBeenCalled()
    expect(m.create).not.toHaveBeenCalled()
  })
})

it('stops a click follow-up if the verified list lacks click restrictions', async () => {
  m.lists.mockResolvedValue({data:{lists:[localList]}})
  render(<MemoryRouter initialEntries={[{pathname:'/dashboard/campaigns',
    state:{draftList:{workspaceId:'workspace',id:localList.id,requireClickList:true}}}]}>
    <CampaignsPage />
  </MemoryRouter>)
  expect(await screen.findByRole('alert')).toHaveTextContent('No broadcast was started')
  expect(screen.queryByLabelText('Audience')).toBeNull()
  expect(m.create).not.toHaveBeenCalled()
})
