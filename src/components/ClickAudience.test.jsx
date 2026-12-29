import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ClickAudience from './ClickAudience'
import { analyticsAPI } from '../lib/api'

vi.mock('../lib/api', () => ({ analyticsAPI: { clickAudience: vi.fn(), saveClickList: vi.fn() } }))
afterEach(() => { cleanup(); vi.resetAllMocks() })
const row = { campaign_id: 'tour', as_of: '2026-12-27T15:00:00Z', events: 12, linked_ids: 8, unlinked_events: 1, matched: 6 }
function start() {
  render(<MemoryRouter><ClickAudience workspaceId="ws" campaignId="tour" /></MemoryRouter>)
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

async function startSave() {
  analyticsAPI.clickAudience.mockResolvedValueOnce({data:{...row,receipt:'list.review'}})
  start()
  const button = await screen.findByRole('button',{name:'Save 6 to a new list'})
  expect(button).toBeDisabled()
  fireEvent.change(screen.getByLabelText('New list name'),{target:{value:' LA follow-up '}})
  fireEvent.click(button)
  fireEvent.click(button)
  expect(analyticsAPI.saveClickList).toHaveBeenCalledTimes(1)
  expect(analyticsAPI.saveClickList).toHaveBeenCalledWith('ws','tour','LA follow-up','list.review')
}
it('confirms only a matching list and membership count', async () => {
  analyticsAPI.saveClickList.mockResolvedValueOnce({data:{list_id:'list',added:6}})
  await startSave()
  expect(await screen.findByText(/Saved 6 to/)).toBeVisible()
  expect(screen.getByRole('button',{name:'Write a follow-up'})).toBeVisible()
})
it('requires another review on conflict', async () => {
  analyticsAPI.saveClickList.mockRejectedValueOnce({response:{status:409}})
  await startSave()
  expect(await screen.findByRole('alert')).toHaveTextContent('refresh the review')
})
it('does not retry an unconfirmed save', async () => {
  analyticsAPI.saveClickList.mockResolvedValueOnce({data:{list_id:'list',added:5}})
  await startSave()
  expect(await screen.findByRole('alert')).toHaveTextContent('Save unconfirmed')
  expect(screen.queryByText('Save 6 to a new list')).toBeNull()
})

it('never offers a follow-up for a different saved list', async () => {
  analyticsAPI.saveClickList.mockResolvedValueOnce({data:{list_id:'other',added:6}})
  await startSave()
  expect(await screen.findByRole('alert')).toHaveTextContent('Save unconfirmed')
  expect(screen.queryByRole('button',{name:'Write a follow-up'})).toBeNull()
})
