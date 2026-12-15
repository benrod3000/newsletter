import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import SendFlow from './SendFlow'

const m = vi.hoisted(() => ({ estimate: vi.fn(), send: vi.fn(), schedule: vi.fn(), test: vi.fn(), toast: vi.fn() }))
vi.mock('../lib/api', () => ({ campaignsAPI: { audienceEstimate: m.estimate, send: m.send, schedule: m.schedule, sendTest: m.test } }))
vi.mock('./Toast', () => ({ useToast: () => ({ addToast: m.toast }) }))

const campaign = { id: 'draft', subject: 'Hello', editor_html: '<p>Hello</p>' }
const estimate = (count) => ({ data: { count, audience: 'confirmed', filters: {} } })

beforeEach(() => {
  vi.resetAllMocks()
  m.test.mockResolvedValue({})
  m.send.mockResolvedValue({ data: { sentCount: 10, remaining: 0 } })
  m.estimate.mockResolvedValue(estimate(10))
})
afterEach(cleanup)

async function review() {
  render(<SendFlow campaign={campaign} workspaceId="workspace" ownEmail="test@example.invalid" onClose={vi.fn()} onSent={vi.fn()} />)
  fireEvent.click(screen.getByRole('button', { name: /looks right/i }))
  fireEvent.click(screen.getByRole('button', { name: 'Send test' }))
  fireEvent.click(await screen.findByRole('button', { name: /i checked it/i }))
  await waitFor(() => expect(screen.getByRole('button', { name: /continue/i })).toBeEnabled())
  fireEvent.click(screen.getByRole('button', { name: /continue/i }))
}

describe('broadcast final review', () => {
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

  it('submits only after a fresh matching estimate', async () => {
    await review()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Send to 10' }))
    await waitFor(() => expect(m.send).toHaveBeenCalledTimes(1))
    expect(m.estimate).toHaveBeenCalledTimes(2)
  })
})
