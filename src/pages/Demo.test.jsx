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
  it('opens a missing-location cohort contact in the passport without inventing evidence', () => {
    renderDemo()
    fireEvent.click(screen.getByRole('button', { name: 'Audience Health', exact: true }))
    expect(screen.getByText('80%')).toBeInTheDocument()
    expect(screen.getByText('90%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /No usable coordinates/ }))
    expect(screen.getByText('20 matching contacts')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /contact181@example.com/ }))
    expect(screen.getByRole('heading', { name: 'contact181@example.com' })).toBeInTheDocument()
    expect(screen.getByText('Not eligible')).toBeInTheDocument()
    expect(screen.getByText('Not established')).toBeInTheDocument()
    expect(screen.getAllByText('Not recorded')).toHaveLength(2)
  })
  it('links a directory record to its matching passport', () => {
    renderDemo()
    fireEvent.click(screen.getByRole('button', { name: 'Audience', exact: true }))
    fireEvent.click(screen.getByRole('button', { name: 'contact2@example.com', exact: true }))
    expect(screen.getByRole('heading', { name: 'contact2@example.com' })).toBeInTheDocument()
    expect(screen.getByText(/sample contact opted out/)).toBeInTheDocument()
    expect(screen.getByText('IP-derived estimate')).toBeInTheDocument()
  })
  it('carries the deduplicated tour audience into broadcast review', () => {
    renderDemo()
    fireEvent.click(screen.getByRole('button', { name: 'Tour Planner' }))
    expect(screen.getByRole('heading', { name: 'One tour. Different audiences.' })).toBeInTheDocument()
    const count = Number(screen.getByText('Unique eligible contacts').nextElementSibling.textContent)
    expect(count).toBeGreaterThan(0)
    expect(Number(screen.getByText('Contacts near multiple stops').nextElementSibling.textContent)).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Review tour announcement' }))
    expect(screen.getByRole('combobox', { name: 'Audience' })).toHaveValue('tour')
    expect(screen.getByText(String(count))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Simulate broadcast' })).toBeDisabled()
  })
  it('opens with the lens and carries an exact eligible selection into review', () => {
    renderDemo()
    expect(screen.getByRole('heading', { name: 'Find the right people. Not just more people.' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /regional launch/i }))
    fireEvent.change(screen.getByLabelText('Saved location source'), { target: { value: 'ip_estimate' } })
    const count = Number(screen.getByText('eligible contacts', { exact: true }).parentElement.textContent.split(' ')[0])
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThan(160)
    fireEvent.click(screen.getByRole('button', { name: 'Review this audience' }))
    expect(screen.getByRole('combobox', { name: 'Audience' })).toHaveValue('lens')
    expect(screen.getByRole('textbox', { name: 'Subject' })).toHaveValue('Something new is coming to your area')
    expect(screen.getByText(String(count))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Simulate broadcast' })).toBeDisabled()
  })
  it('does not restore a previously tested subject after changing it', () => {
    renderDemo()
    fireEvent.click(screen.getByRole('button', { name: 'Broadcast review' }))
    fireEvent.click(screen.getByRole('button', { name: 'Simulate test email' }))
    const subject = screen.getByRole('textbox', { name: 'Subject' })
    const original = subject.value
    fireEvent.change(subject, { target: { value: 'Changed' } })
    fireEvent.change(subject, { target: { value: original } })
    expect(screen.getByRole('checkbox', { name: /reviewed the sample test/i })).toBeDisabled()
  })
  it('shows sample data and filters eligible contacts', () => {
    renderDemo()
    expect(screen.getAllByText(/200 fictional contacts/).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: 'Audience', exact: true }))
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
