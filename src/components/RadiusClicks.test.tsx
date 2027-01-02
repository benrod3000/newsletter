import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { analyticsAPI } from '../lib/api'
import AudienceReceipt from './AudienceReceipt'

vi.mock('../lib/api', () => ({ analyticsAPI: { radiusClicks: vi.fn() } }))
afterEach(() => { cleanup(); vi.resetAllMocks() })
const review = vi.mocked(analyticsAPI.radiusClicks)
const row = { eligible: 48, matched: 12, broadcasts: 3, as_of: '2027-01-02T14:00:00Z', receipt: 'list.review' }
const selection = { areas: '34,-118,10;33,-117,15', coordinate_source: 'ip_estimate' }
const props = {
  workspaceId: 'ws', selection, areas: [{ radius: 10 }, { radius: 15 }], sourceLabel: 'IP-derived estimate',
  total: 68, emailReach: 48, loading: false, failed: false, otherFilters: false, canEdit: true, busy: false,
  onCreateList: vi.fn(), onExport: vi.fn(),
}
function Location() {
  const { pathname, state } = useLocation()
  return <output data-testid="location">{JSON.stringify([pathname, state])}</output>
}
function receipt(change: Partial<typeof props> = {}) {
  return <MemoryRouter><AudienceReceipt {...props} {...change} /><Location /></MemoryRouter>
}
const toggle = () => fireEvent.click(screen.getByRole('checkbox', { name: 'Only contacts who clicked' }))
const reply = (value: object) => review.mockResolvedValueOnce({ data: value } as Awaited<ReturnType<typeof analyticsAPI.radiusClicks>>)

it('keeps the full radius available by default, then opens the exact protected list for a draft', async () => {
  reply(row)
  reply({ list_id: 'list', added: 12 })
  render(receipt())
  expect(review).not.toHaveBeenCalled()
  expect(screen.getByText('Create list from these')).toBeVisible()
  toggle()
  expect(await screen.findByText(/12 of 48 eligible/)).toBeVisible()
  expect(screen.queryByText('Create list from these')).toBeNull()
  expect(screen.queryByText('Export these 68')).toBeNull()
  expect(review).toHaveBeenNthCalledWith(1, 'ws', selection, expect.any(AbortSignal))
  fireEvent.change(screen.getByLabelText('New list name'), { target: { value: ' LA ' } })
  fireEvent.click(screen.getByText('Save 12 to a new list'))
  fireEvent.click(await screen.findByText('Write a follow-up'))
  expect(review).toHaveBeenNthCalledWith(2, 'ws', selection, undefined, { name: 'LA', receipt: 'list.review' })
  expect(JSON.parse(screen.getByTestId('location').textContent)).toEqual(['/dashboard/campaigns',
    { draftList: { workspaceId: 'ws', id: 'list', requireClickList: true } }])
  expect(props.onCreateList).not.toHaveBeenCalled()
})

it.each([{ canEdit: false }, { loading: true }, { failed: true }, { busy: true }, { areas: [] },
  { otherFilters: true }, { emailReach: 0 }, { emailReach: 69 }])('requires an editable, resolved map %j', change => {
  render(receipt(change))
  expect(screen.queryByRole('checkbox')).toBeNull()
  expect(review).not.toHaveBeenCalled()
})

it.each([
  [{ matched: 0, broadcasts: 0, receipt: null }, /No sent email broadcasts/],
  [{ matched: 0, broadcasts: 1, receipt: null }, /Checked 1 email broadcast\./],
  [{ eligible: 47 }, /eligible count changed/],
  [{ matched: 49 }, /Couldn’t verify/],
  [{ receipt: null }, /Couldn’t verify/],
  [{ broadcasts: 4 }, /Couldn’t verify/],
] as const)('never substitutes the full list on an empty or invalid review %j', async (change, expected) => {
  reply({ ...row, ...change })
  render(receipt())
  toggle()
  expect(await screen.findByText(expected)).toBeVisible()
  expect(screen.queryByLabelText('New list name')).toBeNull()
  expect(screen.queryByText('Create list from these')).toBeNull()
  toggle()
  expect(screen.getByText('Create list from these')).toBeVisible()
})

it('discards a review if the area, workspace or source changes mid-request', async () => {
  review.mockImplementation(() => new Promise(() => {}))
  const view = render(receipt())
  for (const change of [{ selection: { ...selection, areas: '34,-118,5' } },
    { selection: { ...selection, coordinate_source: 'unknown', areas: '34,-118,5' } },
    { workspaceId: 'next', selection: { ...selection, coordinate_source: 'unknown', areas: '34,-118,5' } }]) {
    toggle()
    const signal = review.mock.calls.at(-1)[2]
    view.rerender(receipt(change))
    expect(signal.aborted).toBe(true)
    expect(screen.getByRole('checkbox')).not.toBeChecked()
  }
})
it('keeps a failed review distinct from zero and blocks stale saves until refreshed', async () => {
  reply(row)
  review.mockRejectedValueOnce({ response: { status: 409 } }).mockRejectedValueOnce(new Error('offline'))
  render(receipt())
  toggle()
  fireEvent.change(await screen.findByLabelText('New list name'), { target: { value: 'LA' } })
  fireEvent.click(screen.getByText('Save 12 to a new list'))
  expect(await screen.findByRole('alert')).toHaveTextContent('refresh the review')
  fireEvent.click(screen.getByText('Refresh nearby clicks'))
  expect(await screen.findByText(/Couldn’t verify/)).toBeVisible()
  expect(screen.queryByText(/12 of 48/)).toBeNull()
  expect(screen.queryByText(/Save 12/)).toBeNull()
})
