import {describe,it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,cleanup} from '@testing-library/react'
import AudienceReceipt from './AudienceReceipt'
afterEach(cleanup)
const props={total:72,loading:false,failed:false,areas:[{city:'Austin',state:'TX',radius:10}],sourceLabel:'IP-derived estimate',otherFilters:true,canEdit:true,busy:false,onCreateList:vi.fn(),onExport:vi.fn()}
describe('applied audience receipt',()=>{
 it('keeps the applied selection actionable when email reach is unavailable',()=>{
  render(<AudienceReceipt {...props}/>)
  expect(screen.getByText('72')).toBeInTheDocument()
  expect(screen.getByText('Austin, TX · 10 mi')).toBeInTheDocument()
  expect(screen.getByText('Location source: IP-derived estimate')).toBeInTheDocument()
  expect(screen.getByText(/reflect your applied filters/)).toBeInTheDocument()
  expect(screen.getByText('Eligible for email')).toBeInTheDocument()
  expect(screen.getByText('Unavailable')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button',{name:'Create list from these'}))
  fireEvent.click(screen.getByRole('button',{name:'Export these 72'}))
  expect(props.onCreateList).toHaveBeenCalledOnce()
  expect(props.onExport).toHaveBeenCalledOnce()
 })
 it('withholds actions and stale counts until the applied filter resolves',()=>{
  const {rerender}=render(<AudienceReceipt {...props} loading/>)
  expect(screen.getByText('Calculating…')).toBeInTheDocument()
  expect(screen.queryByText('72')).not.toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  rerender(<AudienceReceipt {...props} failed/>)
  expect(screen.getByText('Unavailable')).toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  rerender(<AudienceReceipt {...props} total={0}/>)
  expect(screen.getByText('0')).toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
 })
 it('keeps list creation and CSV export restricted to editing roles',()=>{
  render(<AudienceReceipt {...props} canEdit={false}/>)
  expect(screen.queryByRole('button',{name:'Create list from these'})).not.toBeInTheDocument()
  expect(screen.queryByRole('button',{name:'Export these 72'})).not.toBeInTheDocument()
 })
})

it('shows a complete breakdown only for the current applied audience', () => {
 const counts={suppressed:2,no_permission:1,unconfirmed:1,other:0}
 const {rerender}=render(<AudienceReceipt {...props} total={7} emailReach={3} exclusions={counts}/>)
 expect(screen.getByText('4 contacts are ineligible for email')).toBeVisible()
 expect(screen.getByText('Suppressed, including opt-outs').nextElementSibling).toHaveTextContent('2')
 expect(screen.getByText('No email permission on file')).toBeVisible()
 expect(screen.getByText('Email unconfirmed')).toBeVisible()
 expect(screen.queryByText('Other eligibility checks')).toBeNull()
 rerender(<AudienceReceipt {...props} total={7} emailReach={4} exclusions={counts}/>)
 expect(screen.getByText(/Breakdown unavailable/)).toBeVisible()
 expect(screen.queryByText('Email unconfirmed')).toBeNull()
 rerender(<AudienceReceipt {...props} total={7} emailReach={3} exclusions={counts} loading/>)
 expect(screen.queryByText(/ineligible for email/)).toBeNull()
 rerender(<AudienceReceipt {...props} total={7} emailReach={7}/>)
 expect(screen.getByText(/All matching contacts/)).toBeVisible()
})
