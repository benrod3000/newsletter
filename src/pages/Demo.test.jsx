import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DemoPage from './Demo'

vi.mock('../components/GeoFilter', () => ({
  default: ({ onChange }) => <button onClick={() => onChange({ locations: [{ lat: 30.2672, lng: -97.7431, radius: 1 }] })}>Apply sample radius</button>,
}))

function renderDemo() {
  return render(<MemoryRouter><DemoPage /></MemoryRouter>)
}

describe('interactive sample workspace', () => {
  it('shows sample data and filters eligible contacts', () => {
    renderDemo()
    expect(screen.getByText(/200 fictional contacts/)).toBeInTheDocument()
    expect(screen.getByText('contact1@example.com')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Email-eligible only' }))
    expect(screen.queryByText('contact1@example.com')).not.toBeInTheDocument()
    expect(screen.getByText('contact3@example.com')).toBeInTheDocument()
  })
  it('requires test and acknowledgment and clears review on content changes', () => {
    renderDemo()
    fireEvent.click(screen.getByRole('button', { name: 'Broadcast review' }))
    const send = screen.getByRole('button', { name: 'Simulate broadcast' })
    expect(send).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Simulate test email' }))
    fireEvent.click(screen.getByRole('checkbox', { name: /reviewed the sample test/i }))
    expect(send).toBeEnabled()
    fireEvent.click(send)
    expect(screen.getByText(/simulation complete for 160 sample recipients/i)).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Subject' }), { target: { value: 'New subject' } })
    expect(send).toBeDisabled()
  })
  it('carries an applied geographic selection into the simulated review', () => {
    renderDemo()
    fireEvent.click(screen.getByRole('button', { name: 'Location' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply sample radius' }))
    fireEvent.click(screen.getByRole('button', { name: 'Review a broadcast to this selection' }))
    expect(screen.getByRole('combobox', { name: 'Audience' })).toHaveValue('local')
    expect(screen.queryByText('160')).not.toBeInTheDocument()
  })
  it('allows safe form customization', () => {
    renderDemo()
    fireEvent.click(screen.getByRole('button', { name: 'Capture forms' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Headline' }), { target: { value: 'Weekend news' } })
    expect(screen.getByText('Weekend news')).toBeInTheDocument()
    expect(screen.getByText(/this preview cannot submit/i)).toBeInTheDocument()
  })
})
