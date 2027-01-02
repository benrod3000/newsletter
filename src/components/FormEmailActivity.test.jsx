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

  it('counts requests, keeps a click without an open and filters without reloading', async () => {
    const submitted = [
      row,
      { ...row, id: 'repeat', email_first_click_at: null },
      { ...row, id: 'click', email: 'other@example.invalid', email_first_open_at: null, email_measurement: 'withdrawn' },
      { ...row, id: 'off', email_measurement: 'off' },
      { ...row, id: 'never-sent', email_status: 'not_sent' },
      { id: 'before', email: 'old@example.invalid' },
    ]
    widgetsAPI.emailHistory.mockResolvedValueOnce({ data: { submissions: submitted } })
      .mockResolvedValueOnce({ data: { submissions: [submitted[3]] } })
    render(<FormEmailActivity workspaceId="one" widgetId="form" />)
    show()
    expect(await screen.findByText('5 of 6')).toBeVisible()
    expect(screen.getByText(/measurement was on/i)).toHaveTextContent('Measurement was on for 3.')
    expect(screen.getAllByRole('listitem')).toHaveLength(6)
    fireEvent.click(screen.getByRole('button', { name: 'Open signal 2' }))
    expect(screen.getAllByText(row.email)).toHaveLength(2)
    expect(screen.queryByText('other@example.invalid')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Download click 2' }))
    expect(screen.getByRole('button', { name: 'Download click 2' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('other@example.invalid')).toBeVisible()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(widgetsAPI.emailHistory).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'All requests 6' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(6)
    fireEvent.click(screen.getByRole('button', { name: 'Open signal 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(await screen.findByText('Not measured')).toBeVisible()
    expect(screen.queryByRole('group', { name: 'Filter recent email requests' })).not.toBeInTheDocument()
  })

  it('keeps unavailable history separate from a measured request with no valid signal', async () => {
    const old = { id: 'old', email: row.email }
    widgetsAPI.emailHistory.mockResolvedValueOnce({ data: { submissions: [old] } })
      .mockResolvedValueOnce({ data: { submissions: [{ ...row, email_first_open_at: 'invalid', email_first_click_at: null }] } })
    render(<FormEmailActivity workspaceId="one" widgetId="form" />)
    show()
    expect(await screen.findByText('0 of 1')).toBeVisible()
    expect(screen.queryByRole('group', { name: 'Filter recent email requests' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('Why can the form total be higher?'))
    expect(screen.getByText(/requests from removed contacts/)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(await screen.findByRole('button', { name: 'Open signal 0' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Download click 0' })).toBeDisabled()
    expect(screen.getAllByText('No signal yet')).toHaveLength(2)
  })
})
