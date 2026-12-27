import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import AudienceReceipt from './AudienceReceipt'

afterEach(cleanup)
const props = { total: 501, loading: false, failed: false, areas: [{radius:25}], sourceLabel:'',
  otherFilters:true, canEdit:true, busy:false, onCreateList:vi.fn(), onExport:vi.fn() }

it('distinguishes zero eligible from unavailable without hiding the matching contacts', () => {
  const {rerender} = render(<AudienceReceipt {...props} emailReach={0} />)
  expect(screen.getByText('0')).toBeVisible()
  for (const value of [undefined, null, -1, 502, 1.5, '386']) {
    rerender(<AudienceReceipt {...props} emailReach={value} />)
    expect(screen.getByText('Unavailable')).toBeVisible()
    expect(screen.getByText('501')).toBeVisible()
    expect(screen.getByRole('button',{name:'Create list from these'})).toBeEnabled()
  }
})

it('hides stale counts during a filter change, on error and after clearing the map', () => {
  const {rerender} = render(<AudienceReceipt {...props} emailReach={386} />)
  expect(screen.getByText('386')).toBeVisible()
  rerender(<AudienceReceipt {...props} emailReach={386} loading />)
  expect(screen.queryByText('386')).toBeNull()
  rerender(<AudienceReceipt {...props} emailReach={386} failed />)
  expect(screen.queryByText('386')).toBeNull()
  rerender(<AudienceReceipt {...props} emailReach={386} areas={[]} />)
  expect(screen.queryByText('Eligible for email')).toBeNull()
})
