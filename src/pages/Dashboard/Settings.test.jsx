import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import SettingsPage from './Settings'

const m = vi.hoisted(() => ({
  session: { workspaceId: 'workspace-a', email: 'owner@example.invalid', role: 'owner' },
  get: vi.fn(), update: vi.fn(), providerStatus: vi.fn(), testProvider: vi.fn(),
  automations: vi.fn(), team: vi.fn(), toast: vi.fn(),
}))
vi.mock('../../stores/authStore', () => ({ useAuthStore: () => m.session }))
vi.mock('../../lib/api', () => ({
  brandingAPI: { get: m.get, update: m.update, providerStatus: m.providerStatus, testProvider: m.testProvider },
  automationsAPI: { list: m.automations },
  usersAPI: { list: m.team },
  getAuthToken: () => 'fixture',
}))
vi.mock('../../components/Toast', () => ({ useToast: () => ({ addToast: m.toast }) }))
vi.mock('../../lib/features', () => ({ SMS_ENABLED: false }))

function payload(name) {
  return { data: { data: { sender_name: name, email_provider: 'sendgrid', brand_colors: { primary: '#f59e0b', secondary: '#18181b' }, has_sendgrid_api_key: true } } }
}

beforeEach(() => {
  vi.clearAllMocks()
  m.session = { workspaceId: 'workspace-a', email: 'owner@example.invalid', role: 'owner' }
  m.get.mockResolvedValue(payload('Workspace A'))
  m.update.mockResolvedValue({})
  m.providerStatus.mockResolvedValue({ data: null })
  m.automations.mockResolvedValue({ data: { automations: [] } })
  m.team.mockResolvedValue({ data: { users: [] } })
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ data: { logs: [] }, tags: [], runs: [], enabled: true }) })))
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('workspace settings', () => {
  it('does not test saved credentials while unsaved changes are visible',async()=>{
    render(<SettingsPage/>)
    fireEvent.change(await screen.findByDisplayValue('Workspace A'),{target:{value:'New sender'}})
    const test=screen.getByRole('button',{name:'Test Provider'})
    expect(test).toBeDisabled()
    fireEvent.click(test)
    expect(m.testProvider).not.toHaveBeenCalled()
    fireEvent.change(screen.getByDisplayValue('New sender'),{target:{value:'Workspace A'}})
    expect(test).toBeEnabled()
  })
  it('does not report an unchecked provider as connected',async()=>{
    m.providerStatus.mockResolvedValue({data:{provider:'sendgrid',configured:true,key_valid:null}})
    render(<SettingsPage/>)
    expect(await screen.findByText('Configured; key check unavailable')).toBeInTheDocument()
  })
  it('discards unsaved settings when the workspace changes', async () => {
    const view = render(<SettingsPage />)
    const key = await screen.findByLabelText('SendGrid API Key')
    fireEvent.change(key, { target: { value: 'unsaved-key' } })
    m.get.mockResolvedValue(payload('Workspace B'))
    m.session = { ...m.session, workspaceId: 'workspace-b' }
    view.rerender(<SettingsPage />)
    expect(await screen.findByDisplayValue('Workspace B')).toBeInTheDocument()
    expect(screen.getByLabelText('SendGrid API Key')).toHaveValue('')
    expect(m.update).not.toHaveBeenCalled()
  })

  it('does not populate the current workspace from a late response', async () => {
    let resolveOld
    m.get.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve }))
    const view = render(<SettingsPage />)
    m.session = { ...m.session, workspaceId: 'workspace-b' }
    m.get.mockResolvedValue(payload('Workspace B'))
    view.rerender(<SettingsPage />)
    await screen.findByDisplayValue('Workspace B')
    await act(async () => { resolveOld(payload('Workspace A')) })
    expect(screen.queryByDisplayValue('Workspace A')).not.toBeInTheDocument()
    expect(screen.getByDisplayValue('Workspace B')).toBeInTheDocument()
  })

  it('sends just the edited field and leaves a saved key untouched', async () => {
    render(<SettingsPage />)
    fireEvent.change(await screen.findByDisplayValue('Workspace A'), { target: { value: 'New sender' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Branding' }))
    await waitFor(() => expect(m.update).toHaveBeenCalledWith('workspace-a', { sender_name: 'New sender' }))
    expect(m.update).toHaveBeenCalledTimes(1)
  })

  it('shows verified enabled status rather than offering another enrollment', async () => {
    render(<SettingsPage />)
    await screen.findByDisplayValue('Workspace A')
    fireEvent.click(screen.getByRole('button', { name: 'Security' }))
    expect(await screen.findByText('Two-factor authentication is active')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Set Up Two-Factor Auth' })).not.toBeInTheDocument()
  })

  it('shows previously enabled automations as paused and removes creation controls', async () => {
    m.automations.mockResolvedValue({ data: { automations: [{ id: 'fixture-trigger', name: 'Saved Welcome', is_active: true, trigger_type: 'subscriber_joined', action_type: 'send_email' }], execution_status: 'paused', creation_available: false } })
    render(<SettingsPage />)
    await screen.findByDisplayValue('Workspace A')
    fireEvent.click(screen.getByRole('button', { name: 'Automations' }))
    expect(await screen.findByText('Saved Welcome')).toBeInTheDocument()
    expect(screen.getByText('Execution paused')).toBeInTheDocument()
    expect(screen.getByText('Previously saved as enabled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /New Automation|Create Automation/ })).not.toBeInTheDocument()
    expect(screen.getByText('Pending contacts are preserved.')).toBeInTheDocument()
  })

  it('distinguishes load failure from an empty automation inventory', async () => {
    m.automations.mockRejectedValue(new Error('unavailable'))
    render(<SettingsPage />)
    await screen.findByDisplayValue('Workspace A')
    fireEvent.click(screen.getByRole('button', { name: 'Automations' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Saved automations unavailable.')
    expect(screen.queryByText('No saved automation definitions.')).not.toBeInTheDocument()
  })

})

it('saves only brand settings and restores typography on a fresh mount',async()=>{
  const record=payload('Workspace A')
  m.get.mockImplementation(async()=>structuredClone(record))
  m.update.mockImplementation(async (_workspace,changes)=>{
    Object.assign(record.data.data,changes)
    return {}
  })
  const first=render(<SettingsPage/>)
  fireEvent.click(await screen.findByLabelText('Include font and button corners in my brand'))
  fireEvent.change(screen.getByLabelText('Font family'),{target:{value:'serif'}})
  fireEvent.change(screen.getByRole('slider',{name:/Button corners/}),{target:{value:'15'}})
  expect(m.update).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button',{name:'Save Branding'}))
  await waitFor(()=>expect(m.update).toHaveBeenCalledWith('workspace-a',{brand_colors:{
    primary:'#f59e0b',secondary:'#18181b',appearance:{font:'serif',radius:15}
  }}))
  await waitFor(()=>expect(m.get.mock.calls.length).toBeGreaterThan(1))
  first.unmount()
  render(<SettingsPage/>)
  expect(await screen.findByLabelText('Font family')).toHaveValue('serif')
  expect(screen.getByRole('slider',{name:/Button corners/})).toHaveValue('15')
})
