import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import DeliveryReview from './DeliveryReview'

const check = vi.hoisted(() => vi.fn())
vi.mock('../../../lib/api', () => ({ campaignsAPI: { reconciliation: check } }))
afterEach(() => { cleanup(); check.mockReset() })

const panel = (role: string) => <DeliveryReview workspaceId="ws" campaignId="campaign" role={role} />

it('keeps viewers out and only requests a review on click', () => {
  const view = render(panel('viewer'))
  expect(screen.queryByRole('button')).toBeNull()
  view.rerender(panel('owner'))
  expect(screen.getByText('Check delivery')).toBeTruthy()
  expect(check).not.toHaveBeenCalled()
})

it('shows the full count, then refreshes without claiming delivery', async () => {
  check.mockResolvedValueOnce({ data: { jobId: 'job', total: 120, readOnly: true,
    candidates: [{ dispatch_started_at: '2026-12-25T01:00:00Z' }] } })
    .mockResolvedValueOnce({ data: { jobId: 'job', total: 0, readOnly: true, candidates: [] } })
  render(panel('editor'))
  fireEvent.click(screen.getByText('Check delivery'))
  expect(await screen.findByText(/120 attempts need review/)).toBeTruthy()
  expect(check).toHaveBeenCalledWith('ws', 'campaign')
  fireEvent.click(screen.getByText('Check again'))
  expect(await screen.findByText(/No unresolved attempts older/)).toBeTruthy()
})

it('does not report a clean result for a missing job or an error', async () => {
  check.mockResolvedValueOnce({ data: { jobId: null, candidates: [] } }).mockRejectedValueOnce(new Error())
  render(panel('owner'))
  fireEvent.click(screen.getByText('Check delivery'))
  expect(await screen.findByText(/Couldn’t verify/)).toBeTruthy()
  fireEvent.click(screen.getByText('Check again'))
  expect(await screen.findByText(/Couldn’t verify/)).toBeTruthy()
})
