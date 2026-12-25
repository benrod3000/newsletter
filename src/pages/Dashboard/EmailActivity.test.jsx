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

it('moves a Monday midnight click to Sunday evening and clears the previous hour', async () => {
  analyticsAPI.heatmap.mockImplementation(async (_, { metric, timeZone }) => {
    const west = timeZone === 'America/Los_Angeles'
    const bestHour = west ? 21 : 0
    const bestDay = west ? 0 : 1
    const bucket = hit => ({ count: Number(hit), pct: hit ? 100 : 0 })
    const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, ...bucket(hour === bestHour) }))
    const days = Array.from({ length: 7 }, (_, day) => ({ day, ...bucket(day === bestDay) }))
    const matrix = days.map(({ day }) => ({ day, counts: hours.map(h => day === bestDay ? h.count : 0) }))
    return { data: { metric, timeZone, hours, days, matrix, bestHour, bestDay, totalEvents: 1 } }
  })
  render(<EmailActivity workspaceId="demo" days={7} />)
  fireEvent.click(screen.getByRole('button', { name: 'Clicks' }))
  const select = screen.getByRole('combobox')
  fireEvent.change(select, { target: { value: 'America/New_York' } })
  fireEvent.click(await screen.findByRole('button', { name: '12am, 1 clicks' }))
  expect(screen.getByText('Monday')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '12am, 1 clicks' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.change(select, { target: { value: 'America/Los_Angeles' } })
  expect(await screen.findByRole('button', { name: '9pm, 1 clicks' })).toBeInTheDocument()
  expect(screen.getByText('Sunday')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '12am, 0 clicks' })).toHaveAttribute('aria-pressed', 'false')
})
