import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ContactSources, { type SourceReport } from './ContactSources'

afterEach(cleanup)
const stats = { new_subscribers: 6, period: { days: 14, truncated: false },
  contact_sources: { forms: 3, imports: 2, unknown: 1 } }
function show(report: SourceReport, canEdit = false) {
  render(<MemoryRouter><ContactSources stats={report} canEdit={canEdit} /></MemoryRouter>)
}
it('links editors to capture forms and accounts for every addition', () => {
  show(stats,true)
  expect(screen.getByRole('link')).toHaveAttribute('href','/dashboard/widgets')
  expect(screen.getByRole('region')).toHaveTextContent('Capture forms3CSV imports2Unknown1')
})
it('shows unknown origins even without any recorded source', () => {
  show({...stats,contact_sources:{forms:0,imports:0,unknown:6}})
  expect(screen.getByText(/Some CSV imports/)).toBeVisible()
  expect(screen.queryByRole('link')).toBeNull()
})
it('keeps editor links away from viewers', () => {
  show(stats)
  expect(screen.queryByRole('link')).toBeNull()
})
it.each([{...stats,new_subscribers:7},{...stats,contact_sources:null},
  {...stats,period:{days:14,truncated:true}},{...stats,contact_sources:{forms:-1,imports:6,unknown:1}}])(
  'omits unreliable totals', report => {
    show(report)
    expect(screen.queryByRole('region')).toBeNull()
  })
