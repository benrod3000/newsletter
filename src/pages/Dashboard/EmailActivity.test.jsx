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
  const select = screen.getByRole('combobox', { name: /Chart time zone/ })
  fireEvent.change(select, { target: { value: 'America/New_York' } })
  fireEvent.click(await screen.findByRole('button', { name: '12am, 1 clicks' }))
  expect(screen.getByText('Monday')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '12am, 1 clicks' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.change(select, { target: { value: 'America/Los_Angeles' } })
  expect(await screen.findByRole('button', { name: '9pm, 1 clicks' })).toBeInTheDocument()
  expect(screen.getByText('Sunday')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '12am, 0 clicks' })).toHaveAttribute('aria-pressed', 'false')
})

function activity(entries) {
  const matrix = Array.from({ length: 7 }, (_, day) => ({ day, counts: Array(24).fill(0) }))
  for (const [day, hour, count] of entries) matrix[day].counts[hour] = count
  const days = matrix.map(({ day, counts }) => ({ day, count: counts.reduce((a, b) => a + b, 0) }))
  const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, count: matrix.reduce((sum, r) => sum + r.counts[hour], 0) }))
  const best = rows => rows.findIndex(r => r.count === Math.max(...rows.map(x => x.count)))
  for (const rows of [days, hours]) for (const row of rows) row.pct = 100 * row.count / rows[best(rows)].count
  return { days, hours, matrix, metric: 'open', totalEvents: entries.reduce((sum, row) => sum + row[2], 0), bestHour: best(hours), bestDay: best(days) }
}

it('uses the actual busiest combination even when Monday and 6pm lead separately', async () => {
  analyticsAPI.heatmap.mockResolvedValueOnce({ data: activity([[1, 9, 4], [1, 10, 4], [2, 18, 6], [3, 18, 3]]) })
  render(<EmailActivity workspaceId="demo" days={14} />)
  expect((await screen.findByText('Tuesday')).parentElement).toHaveTextContent('Tuesday at 6pm · 6 opens')
  const picker = screen.getByLabelText('Compare weekdays by hour')
  fireEvent.change(picker, { target: { value: '18' } })
  expect(screen.getByRole('status')).toHaveTextContent('9 opens · 53%')
  fireEvent.click(screen.getByRole('button', { name: '6pm, 9 opens' }))
  expect(picker).toHaveValue('')
})

it('reports tied slots without picking the first one', async () => {
  analyticsAPI.heatmap.mockResolvedValueOnce({ data: activity([[1, 0, 2], [5, 23, 2]]) })
  render(<EmailActivity workspaceId="demo" days={14} />)
  expect(await screen.findByText(/2 weekday and hour combinations tied at 2 opens each/)).toBeVisible()
})

it('withholds the chart when the hourly totals disagree with the weekday breakdown', async () => {
  const data = activity([[1, 10, 2]])
  data.hours[10].count = 3
  analyticsAPI.heatmap.mockResolvedValueOnce({ data })
  render(<EmailActivity workspaceId="demo" days={14} />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load opens')
  expect(screen.queryByText('Busiest weekday and hour')).toBeNull()
})

it.each([[1,'All 6 opens came on one Tuesday.'],[2,'Those opens were recorded on 2 different Tuesdays.']])(
  'explains a peak across %i local dates and compares that hour', async (dates, explanation) => {
    const data = activity([[2,18,6],[3,18,3]])
    data.matrix[2].activeDates = Array(24).fill(0)
    data.matrix[2].activeDates[18] = dates
    analyticsAPI.heatmap.mockResolvedValueOnce({ data })
    render(<EmailActivity workspaceId="demo" days={14} />)
    expect(await screen.findByText(explanation)).toBeVisible()
    fireEvent.click(screen.getByRole('button',{name:'Compare 6pm across weekdays'}))
    expect(screen.getByLabelText('Compare weekdays by hour')).toHaveValue('18')
    fireEvent.click(screen.getByRole('button',{name:'Show all hours'}))
    expect(screen.getByLabelText('Compare weekdays by hour')).toHaveValue('')
  })
it('skips impossible date totals without losing the original chart', async () => {
  const data = activity([[2,18,6]])
  data.matrix[2].activeDates = Array(24).fill(5)
  analyticsAPI.heatmap.mockResolvedValueOnce({data})
  render(<EmailActivity workspaceId="demo" days={14} />)
  expect(await screen.findByText('Tuesday')).toBeVisible()
  expect(screen.queryByText(/different Tuesdays/)).toBeNull()
})
