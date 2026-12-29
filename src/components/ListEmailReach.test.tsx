import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import ListEmailReach from './ListEmailReach'

const emailReach = vi.hoisted(() => vi.fn())
vi.mock('../lib/api', () => ({ listsAPI: { emailReach } }))
afterEach(() => { cleanup(); emailReach.mockReset() })
const result = (count: number, id = 'la') => ({data: {
  list_id: id, workspace_id: 'ws', total: 4, email_eligible: count,
}})

it('refreshes the current list and distinguishes a measured zero from an error', async () => {
  emailReach.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(result(0)).mockResolvedValueOnce(result(1))
  render(<ListEmailReach workspaceId="ws" listId="la" />)
  fireEvent.click(await screen.findByText('Retry count'))
  expect(await screen.findByText(/0 of 4 list contacts/)).toBeVisible()
  fireEvent.click(screen.getByText('Refresh count'))
  expect(await screen.findByText(/1 of 4 list contacts/)).toBeVisible()
})

it('drops stale results when changing lists and rejects inconsistent counts', async () => {
  emailReach.mockResolvedValueOnce(result(2)).mockResolvedValueOnce(result(5, 'ny'))
  const {rerender} = render(<ListEmailReach workspaceId="ws" listId="la" />)
  expect(await screen.findByText(/2 of 4 list contacts/)).toBeVisible()
  rerender(<ListEmailReach workspaceId="ws" listId="ny" />)
  expect(screen.queryByText(/2 of 4/)).toBeNull()
  expect(await screen.findByText('List eligibility unavailable.')).toBeVisible()
})

it('rejects an otherwise valid count from a different workspace', async () => {
  emailReach.mockResolvedValueOnce(result(2))
  render(<ListEmailReach workspaceId="other" listId="la" />)
  expect(await screen.findByText('List eligibility unavailable.')).toBeVisible()
})
