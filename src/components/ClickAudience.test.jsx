import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ClickAudience from './ClickAudience'
import { analyticsAPI } from '../lib/api'

vi.mock('../lib/api', () => ({ analyticsAPI: { clickAudience: vi.fn() } }))
afterEach(() => { cleanup(); vi.resetAllMocks() })
const row = { campaign_id: 'tour', as_of: '2026-12-27T15:00:00Z', events: 12, linked_ids: 8, unlinked_events: 1, matched: 6 }
function start() {
  render(<ClickAudience workspaceId="ws" campaignId="tour" />)
  expect(analyticsAPI.clickAudience).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Review click audience' }))
}
it('clears previous results when a refresh fails', async () => {
  analyticsAPI.clickAudience.mockResolvedValueOnce({data:row}).mockRejectedValueOnce(new Error('offline'))
  start()
  expect(await screen.findByText(/6 of 8/)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Refresh click audience' }))
  expect(await screen.findByText(/Couldn’t verify/)).toBeVisible()
  expect(screen.queryByText(/6 of 8/)).toBeNull()
})
it.each([{campaign_id:'other'}, {events:8}, {unlinked_events:-1}, {matched:9}, {matched:null}, {as_of:'invalid'}])('rejects inconsistent results %j', async bad => {
  analyticsAPI.clickAudience.mockResolvedValueOnce({data:{...row,...bad}})
  start()
  expect(await screen.findByText(/Couldn’t verify/)).toBeVisible()
})
it('shows detached clicks without inventing matches', async () => {
  analyticsAPI.clickAudience.mockResolvedValueOnce({data:{...row,linked_ids:0,matched:0,unlinked_events:12}})
  start()
  expect(await screen.findByText(/No linked contacts to check/)).toBeVisible()
})
