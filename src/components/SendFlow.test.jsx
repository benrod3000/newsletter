import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import SendFlow from './SendFlow'

const m = vi.hoisted(() => ({ estimate: vi.fn(), send: vi.fn(), schedule: vi.fn(), test: vi.fn(), toast: vi.fn() }))
vi.mock('../lib/api', () => ({ campaignsAPI: { audienceEstimate: m.estimate, send: m.send, schedule: m.schedule, sendTest: m.test } }))
vi.mock('./Toast', () => ({ useToast: () => ({ addToast: m.toast }) }))

const campaign = { id: 'draft', updated_at: 'revision-1', subject: 'Hello', editor_html: '<p>Hello</p>' }
const estimate = (count) => ({ data: { count, audience: 'confirmed', filters: {} } })

beforeEach(() => {
  vi.resetAllMocks()
  m.test.mockResolvedValue({ data: { review_receipt: 'receipt-1', revision: 'revision-2' } })
  m.send.mockResolvedValue({ data: { sentCount: 10, remaining: 0 } })
  m.estimate.mockResolvedValue(estimate(10))
})
afterEach(cleanup)

async function review(lists = [], draft = campaign) {
  render(<SendFlow lists={lists} campaign={draft} workspaceId="workspace" ownEmail="test@example.invalid" onClose={vi.fn()} onSent={vi.fn()} />)
  fireEvent.click(screen.getByRole('button', { name: /looks right/i }))
  fireEvent.click(screen.getByRole('button', { name: 'Send test' }))
  fireEvent.click(await screen.findByRole('button', { name: /i checked it/i }))
  await waitFor(() => expect(screen.getByRole('button', { name: /continue/i })).toBeEnabled())
  fireEvent.click(screen.getByRole('button', { name: /continue/i }))
}

describe('broadcast final review', () => {
  it('shows a visible step label and retains the gated review sequence', () => {
    render(<SendFlow campaign={campaign} workspaceId="workspace" ownEmail="test@example.invalid" onClose={vi.fn()} />)
    expect(screen.getByText(/^Step 1 of 4/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /looks right/i }))
    expect(screen.getByText(/^Step 2 of 4/)).toBeInTheDocument()
    expect(screen.getByRole('button',{name:/send a test first/i})).toBeDisabled()
    expect(m.send).not.toHaveBeenCalled()
  })
  it('does not allow an unverified test response to advance', async () => {
    m.test.mockResolvedValue({ data: { ok: true } })
    render(<SendFlow campaign={campaign} workspaceId="workspace" ownEmail="test@example.invalid" onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /looks right/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Send test' }))
    await waitFor(() => expect(m.toast).toHaveBeenCalledWith(expect.stringContaining('verification is unavailable'), 'error'))
    expect(screen.getByRole('button', { name: /send a test first/i })).toBeDisabled()
    expect(m.send).not.toHaveBeenCalled()
  })

  it('requires acknowledgment and returns to review when the count changes', async () => {
    m.estimate.mockResolvedValueOnce(estimate(10)).mockResolvedValue(estimate(11))
    await review()
    const send = screen.getByRole('button', { name: 'Send to 10' })
    expect(send).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(send)
    expect(await screen.findByText(/recipient count or targeting changed/i)).toBeInTheDocument()
    expect(m.send).not.toHaveBeenCalled()
    expect(m.schedule).not.toHaveBeenCalled()
  })

  it('shows a persistent sandbox explanation and blocks review', async () => {
    m.test.mockRejectedValue({response:{data:{error:'Sandbox is on. No test email was sent.'}}})
    render(<SendFlow campaign={campaign} workspaceId="workspace" ownEmail="test@example.invalid" onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', {name:/looks right/i}))
    fireEvent.click(screen.getByRole('button', {name:'Send test'}))
    expect(await screen.findByRole('alert')).toHaveTextContent('Sandbox is on')
    expect(screen.getByRole('button',{name:/send a test first/i})).toBeDisabled()
    expect(m.estimate).not.toHaveBeenCalled()
  })
  it('requires a new test after editing the test address', async () => {
    render(<SendFlow campaign={campaign} workspaceId="workspace" ownEmail="test@example.invalid" onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', {name:/looks right/i}))
    fireEvent.click(screen.getByRole('button', {name:'Send test'}))
    await screen.findByRole('button',{name:/i checked it/i})
    fireEvent.change(screen.getByLabelText('Test recipient email'),{target:{value:'other@example.invalid'}})
    expect(screen.getByRole('button',{name:/send a test first/i})).toBeDisabled()
  })
  it('names the selected list and stops a same-size list swap', async () => {
    const list = id => ({data:{count:10,audience:'list:'+id,filters:{list_id:id}}})
    m.estimate.mockResolvedValueOnce(list('la')).mockResolvedValue(list('sd'))
    await review([{id:'la',name:'Los Angeles'},{id:'sd',name:'San Diego'}], {...campaign, audience:'list:la'})
    expect(screen.getByText('List: Los Angeles')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button',{name:'Send to 10'}))
    expect(await screen.findByText(/recipient list doesn’t match/)).toBeInTheDocument()
    expect(screen.queryByText('List: San Diego')).not.toBeInTheDocument()
    expect(screen.getByRole('button', {name:/continue/i})).toBeDisabled()
    expect(m.send).not.toHaveBeenCalled()
    expect(m.schedule).not.toHaveBeenCalled()
  })
  it.each([
    ['confirmed', null],
    ['list:sd', 'sd'],
    ['list:la', 'sd'],
    ['list:la', null],
  ])('blocks the first estimate if %s and list ID %s do not verify the saved list', async (audience, list_id) => {
    m.estimate.mockResolvedValue({data:{count:10,audience,filters:{list_id}}})
    render(<SendFlow campaign={{...campaign, audience:'list:la'}} workspaceId="workspace"
      ownEmail="test@example.invalid" onClose={vi.fn()} onSent={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: /looks right/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Send test' }))
    fireEvent.click(await screen.findByRole('button', { name: /i checked it/i }))
    expect(await screen.findByText(/recipient list doesn’t match/)).toBeInTheDocument()
    expect(screen.getByRole('button', {name:/continue/i})).toBeDisabled()
    expect(m.send).not.toHaveBeenCalled()
    expect(m.schedule).not.toHaveBeenCalled()
  })
  it('submits only after a fresh matching estimate', async () => {
    await review()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Send to 10' }))
    await waitFor(() => expect(m.send).toHaveBeenCalledTimes(1))
    expect(m.estimate).toHaveBeenCalledTimes(2)
    expect(m.test).toHaveBeenCalledWith('workspace', 'draft', 'test@example.invalid', 'revision-1')
    expect(m.send).toHaveBeenCalledWith('workspace', 'draft', 'receipt-1')
  })

  it('explains a click list at recipient review and when scheduling', async () => {
    m.estimate.mockResolvedValue({data:{count:6,audience:'list:la',filters:{list_id:'la'}}})
    render(<SendFlow lists={[{id:'la',name:'Presale',click_derived:true}]} campaign={{...campaign,audience:'list:la'}}
      workspaceId="workspace" ownEmail="test@example.invalid" onClose={vi.fn()} onSent={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', {name:/looks right/i}))
    fireEvent.click(screen.getByRole('button', {name:'Send test'}))
    fireEvent.click(await screen.findByRole('button', {name:/i checked it/i}))
    expect(await screen.findByText(/saved click list can shrink/i)).toHaveTextContent(/withdrawing tracking/)
    fireEvent.click(screen.getByRole('button', {name:/continue/i}))
    expect(screen.getByText(/Later clicks won’t add anyone/)).toBeVisible()
    fireEvent.click(screen.getByRole('radio', {name:/schedule/i}))
    expect(screen.getByText(/Later clicks won’t add anyone/)).toBeVisible()
    expect(screen.queryByText(/eligible contacts added before then/i)).toBeNull()
    expect(m.send).not.toHaveBeenCalled()
    expect(m.schedule).not.toHaveBeenCalled()
  })

  it('avoids promising additions when list metadata is unavailable', async () => {
    m.estimate.mockResolvedValue({data:{count:6,audience:'list:la',filters:{list_id:'la'}}})
    await review([{id:'other',click_derived:false}], {...campaign,audience:'list:la'})
    fireEvent.click(screen.getByRole('radio', {name:/schedule/i}))
    expect(screen.getByText(/checks list membership and email eligibility/)).toBeVisible()
    expect(screen.queryByText(/eligible contacts added before then/i)).toBeNull()
    expect(screen.queryByText(/saved click list can shrink/i)).toBeNull()
  })

  it('explains scheduled list changes and blocks scheduling if the list changes during review', async () => {
    const estimateFor = id => ({data:{count:10,audience:'list:'+id,filters:{list_id:id}}})
    m.estimate.mockResolvedValueOnce(estimateFor('la')).mockResolvedValue(estimateFor('sd'))
    await review([{id:'la', name:'Los Angeles', click_derived:false}], {...campaign, audience:'list:la'})
    expect(screen.queryByText(/checks list membership/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', {name:/schedule/i}))
    expect(screen.getByText(/checks list membership/)).toHaveTextContent(/eligible contacts added before then/i)
    fireEvent.change(screen.getByLabelText(/Start no earlier than/i), {target:{value:'2099-01-01T12:00'}})
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', {name:'Schedule'}))
    expect(await screen.findByText(/recipient list doesn’t match/)).toBeInTheDocument()
    expect(m.schedule).not.toHaveBeenCalled()
    expect(m.send).not.toHaveBeenCalled()
  })

  it('describes the selected scheduled time as earliest eligibility, not guaranteed delivery', async () => {
    m.schedule.mockResolvedValue({ data: { ok: true } })
    await review()
    fireEvent.click(screen.getByRole('radio', { name: /schedule/i }))
    const input = screen.getByLabelText(/Start no earlier than/i)
    fireEvent.change(input, { target: { value: '2099-01-01T12:00' } })
    expect(screen.getByText(/eligible for processing from/i)).toHaveTextContent(/processing and delivery can be delayed/i)
    expect(screen.getByText(/scheduler normally checks/i)).toHaveTextContent(/every five minutes/i)
    expect(screen.queryByText(/This will go out on/i)).not.toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Schedule' })
    expect(button).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(button)
    await waitFor(() => expect(m.schedule).toHaveBeenCalledWith('workspace', 'draft', new Date('2099-01-01T12:00').toISOString(), 'receipt-1'))
    expect(m.send).not.toHaveBeenCalled()
    await waitFor(() => expect(m.toast).toHaveBeenCalledWith(expect.stringContaining('Eligible for processing from'), 'success'))
  })
})
