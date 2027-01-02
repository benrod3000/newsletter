import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import FormEmailActivity, { EmailReceipt } from './FormEmailActivity'
import { widgetsAPI } from '../lib/api'

vi.mock('../lib/api', () => ({ widgetsAPI: { emailHistory: vi.fn() } }))
const row = { id: 'request', email: 'fan@example.invalid', email_status: 'accepted', email_measurement: 'download_v1',
  created_at: '2027-01-01T12:00:00Z', email_status_at: '2027-01-01T12:00:01Z',
  email_first_open_at: '2027-01-01T12:05:00Z', email_first_click_at: '2027-01-01T12:06:00Z' }
const show = () => fireEvent.click(screen.getByRole('button', { name: 'Recent download emails' }))
beforeEach(() => vi.resetAllMocks())

describe('Download email history', () => {
  it('loads only on request and clears the previous workspace', async () => {
    widgetsAPI.emailHistory.mockResolvedValueOnce({ data: { submissions: [row] } })
      .mockResolvedValueOnce({ data: { submissions: [] } })
    const { rerender, container } = render(<FormEmailActivity workspaceId="one" widgetId="form" />)
    expect(widgetsAPI.emailHistory).not.toHaveBeenCalled()
    show()
    expect(await screen.findByText(row.email)).toBeInTheDocument()
    expect(screen.getByText('First open signal')).toBeInTheDocument()
    expect(screen.getByText('First download click')).toBeInTheDocument()
    expect(Array.from(container.querySelectorAll('time'), t => t.dateTime)).toEqual([
      row.created_at, row.email_status_at, row.email_first_open_at, row.email_first_click_at,
    ])
    rerender(<FormEmailActivity workspaceId="two" widgetId="other" />)
    expect(screen.queryByText(row.email)).not.toBeInTheDocument()
    expect(await screen.findByText('No recent linked requests.')).toBeInTheDocument()
  })
  it('distinguishes an unavailable report from an empty one', async () => {
    widgetsAPI.emailHistory.mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ data: { submissions: [row] } })
    render(<FormEmailActivity workspaceId="one" widgetId="form" />)
    show()
    expect(await screen.findByText('Email history unavailable.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText(row.email)).toBeInTheDocument()
  })
  it('keeps old requests, unmeasured mail, unknown acceptance and opt-outs distinct', () => {
    const { rerender } = render(<EmailReceipt record={{}} />)
    expect(screen.getByText(/history unavailable/i)).toBeInTheDocument()
    rerender(<EmailReceipt record={{ ...row, email_measurement: 'off' }} />)
    expect(screen.getByText('Not measured')).toBeInTheDocument()
    expect(screen.queryByText('First open signal')).not.toBeInTheDocument()
    rerender(<EmailReceipt record={{ ...row, email_status: 'unconfirmed', email_first_open_at: null }} />)
    expect(screen.getByText('Unconfirmed')).toBeInTheDocument()
    expect(screen.getByText('No signal yet')).toBeInTheDocument()
    rerender(<EmailReceipt record={{ ...row, email_measurement: 'withdrawn' }} />)
    expect(screen.getByText('Tracking turned off.')).toBeInTheDocument()
    expect(screen.getByText('First open signal')).toBeInTheDocument()
    rerender(<EmailReceipt record={{ email_status: 'not_sent' }} />)
    expect(screen.getByText('Not sent')).toBeInTheDocument()
  })
})
