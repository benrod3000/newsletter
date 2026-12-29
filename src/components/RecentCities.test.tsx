import {afterEach, expect, it} from 'vitest'
import {cleanup, render, screen} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import RecentCities, {type CityReport} from './RecentCities'

afterEach(cleanup)
const stats = {new_subscribers:60, previous:{new_subscribers:64}, period:{days:14,truncated:false},
  recent_cities:{labeled:45,top:[{label:'San Diego',count:18}]}}
function show(report: CityReport) {
  render(<MemoryRouter><RecentCities stats={report} workspaceId="test"/></MemoryRouter>)
}
it('distinguishes additions from city coverage and keeps the label out of the URL', () => {
  show(stats)
  expect(screen.getByText(/4 fewer than the previous 14 days/)).toBeVisible()
  expect(screen.getByText(/45 of 60/)).toBeVisible()
  expect(screen.getByRole('link',{name:/San Diego/})).toHaveAttribute('href','/dashboard/subscribers?view=geography')
})
it('omits comparisons with missing history', () => {
  show({...stats,previous:undefined})
  expect(screen.queryByText(/previous/)).toBeNull()
  expect(screen.getByRole('link')).toBeVisible()
})
it.each([{...stats,period:{days:14,truncated:true}},{...stats,new_subscribers:40},
  {...stats,recent_cities:null},{...stats,recent_cities:{labeled:5,top:stats.recent_cities.top}}])(
  'withholds incomplete or inconsistent discoveries', report => {
    show(report)
    expect(screen.queryByRole('region')).toBeNull()
  })
