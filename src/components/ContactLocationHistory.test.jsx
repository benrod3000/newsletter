import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ContactLocationHistory from './ContactLocationHistory'
import { subscribersAPI } from '../lib/api'

vi.mock('../lib/api', () => ({ subscribersAPI: { submissions: vi.fn() } }))
const record = { id: 'example', created_at: '2026-12-15T00:00:00Z', location_source: 'browser_reported', latitude: 0, longitude: 0, ip_address: '203.0.113.42', ip_context: { city: 'Sample city', country: 'US', latitude: 32.7, longitude: -117.1 } }
beforeEach(() => vi.resetAllMocks())
const mount = () => render(<ContactLocationHistory workspaceId="workspace" subscriberId="contact"/>)
describe('contact location history', () => {
  it('distinguishes network and device coordinates and displays IP only when allowed', async () => {
    subscribersAPI.submissions.mockResolvedValue({ data: { submissions: [record], includes_ip: true } })
    mount()
    expect(await screen.findByText('Visitor-shared device location')).toBeInTheDocument()
    expect(screen.getByText('Sample city')).toBeInTheDocument()
    expect(screen.getByText('0.000, 0.000')).toBeInTheDocument()
    expect(screen.getByText('32.700, -117.100')).toBeInTheDocument()
    expect(screen.getByText('203.0.113.42')).toBeInTheDocument()
  })
  it('does not present legacy data as verified or show IP to editors', async () => {
    subscribersAPI.submissions.mockResolvedValue({ data: { submissions: [{...record, location_source: null, ip_context: null}], includes_ip: false } })
    mount()
    expect(await screen.findByText('Source unknown (legacy)')).toBeInTheDocument()
    expect(screen.queryByText('203.0.113.42')).not.toBeInTheDocument()
    expect(screen.getByText('No independent network geography recorded.')).toBeInTheDocument()
  })
  it('distinguishes a failed request from an empty history and retries', async () => {
    subscribersAPI.submissions.mockRejectedValueOnce(new Error('failed')).mockResolvedValueOnce({ data: { submissions: [] } })
    mount()
    expect(await screen.findByText('Submission history unavailable.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('No capture form submissions recorded.')).toBeInTheDocument()
  })
})
