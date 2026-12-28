import {afterEach, expect, it, vi} from 'vitest'
import {cleanup, render, screen, fireEvent} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import ImportAudienceSummary, { CsvCities } from './ImportAudienceSummary'

const overview = vi.hoisted(() => vi.fn())
vi.mock('../lib/api', () => ({analyticsAPI:{overview}}))
afterEach(() => { cleanup(); overview.mockReset() })
const show = () => render(<MemoryRouter><ImportAudienceSummary workspaceId="example"/></MemoryRouter>)

it('keeps eligibility and coordinates separate without guessing their overlap', async () => {
  overview.mockResolvedValue({data:{data:{total_subscribers:240, reachable_email_subscribers:210, located_subscribers:145}}})
  show()
  expect(await screen.findByText(/240 contacts on file. 210 eligible for email. 145 with coordinates/)).toBeVisible()
  expect(screen.getByText(/95 contacts lack coordinates/)).toBeVisible()
  expect(screen.getByRole('link',{name:'Review location gaps'})).toHaveAttribute('href','/dashboard/subscribers?coordinate_source=missing')
  expect(screen.getByRole('link',{name:'Open Audience Atlas'})).toHaveAttribute('href','/dashboard/subscribers?view=geography')
})

it('does not show unavailable or inconsistent counts as zero', async () => {
  overview.mockResolvedValue({data:{data:{total_subscribers:4, reachable_email_subscribers:5}}})
  show()
  expect(await screen.findByText(/Email eligibility unavailable. Location coverage unavailable/)).toBeVisible()
  expect(screen.queryByText('Review missing locations')).toBeNull()
})

it('keeps the import separate from a failed overview request', async () => {
  overview.mockRejectedValue(new Error('offline'))
  show()
  expect(await screen.findByText(/Workspace totals unavailable/)).toBeVisible()
  expect(screen.getByRole('link',{name:'Check Overview'})).toHaveAttribute('href','/dashboard')
})

it('opens only the chosen city with its region and leaves the report intact', () => {
  const onExplore = vi.fn()
  render(<CsvCities cities={{total:5,labeled:5,conflicts:0,top:[
    {label:'Portland, OR',count:3},{label:'Portland, ME',count:2},
  ]}} onExplore={onExplore}/>)
  expect(onExplore).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button',{name:'Explore Portland, ME in Audience Atlas'}))
  expect(onExplore).toHaveBeenCalledExactlyOnceWith('Portland, ME')
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
})
