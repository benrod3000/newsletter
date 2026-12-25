import { expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { analyticsAPI } from '../../lib/api'
import EmailActivity from './EmailActivity'

vi.mock('../../lib/api', () => ({ analyticsAPI: { heatmap: vi.fn() } }))

it('keeps the chosen clock across metrics and ignores late replies from the previous zone', async () => {
  let finish
  analyticsAPI.heatmap.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
    .mockResolvedValueOnce({ data: { totalEvents: 0, metric: 'open' } })
    .mockResolvedValueOnce({ data: { totalEvents: 0, metric: 'click' } })
  render(<EmailActivity workspaceId="demo" days={30} />)
  const select = screen.getByRole('combobox', { name: /Chart time zone/ })
  expect(select.value).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone)
  const timeZone = select.value === 'America/Los_Angeles' ? 'UTC' : 'America/Los_Angeles'
  fireEvent.change(select, { target: { value: timeZone } })
  expect(await screen.findByText(/No recorded opens/)).toBeInTheDocument()
  expect(analyticsAPI.heatmap).toHaveBeenLastCalledWith('demo', { days: 30, metric: 'open', timeZone })
  await act(async () => { finish({ data: null }) })
  expect(screen.queryByRole('alert')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Clicks' }))
  expect(await screen.findByText(/No recorded clicks/)).toBeInTheDocument()
  expect(analyticsAPI.heatmap).toHaveBeenLastCalledWith('demo', { days: 30, metric: 'click', timeZone })
})
