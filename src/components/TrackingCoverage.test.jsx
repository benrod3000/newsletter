import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import TrackingCoverage from './TrackingCoverage'

afterEach(cleanup)

describe('TrackingCoverage', () => {
  it('shows the eligible denominator and updates it when permission changes', () => {
    const { rerender } = render(<TrackingCoverage eligible={40} permitted={10} />)
    expect(screen.getByText('25.0%')).toBeInTheDocument()
    expect(screen.getByText(/10 of 40 email-eligible contacts/)).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('max', '40')
    rerender(<TrackingCoverage eligible={40} permitted={0} />)
    expect(screen.getByText('0.0%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '0')
  })
  it('keeps an empty audience distinct from missing coverage', () => {
    const { rerender } = render(<TrackingCoverage eligible={0} permitted={0} />)
    expect(screen.getByText(/No email-eligible contacts yet/)).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).toBeNull()
    rerender(<TrackingCoverage eligible={12} />)
    expect(screen.getByText(/Permission counts unavailable/)).toBeInTheDocument()
    rerender(<TrackingCoverage eligible={12} permitted={14} />)
    expect(screen.getByText(/Permission counts unavailable/)).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })
  it('avoids rounding partial coverage to zero or full coverage', () => {
    const { rerender } = render(<TrackingCoverage eligible={10000} permitted={1} />)
    expect(screen.getByText('<0.1%')).toBeInTheDocument()
    rerender(<TrackingCoverage eligible={10000} permitted={9999} />)
    expect(screen.getByText('>99.9%')).toBeInTheDocument()
  })
})
