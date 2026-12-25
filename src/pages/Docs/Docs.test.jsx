import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Quickstart from './Quickstart'
import FAQ from './FAQ'
import DocsIntro from './DocsIntro'
import DocsLayout from './DocsLayout'

describe('product documentation', () => {
  it('guides through provider configuration, consent and test review', () => {
    render(<MemoryRouter><Quickstart /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'interactive demo' })).toHaveAttribute('href', '/demo')
    expect(screen.getByText(/fictional contacts and never sends email/i)).toBeInTheDocument()
    expect(screen.getByText('Identity & sending')).toBeInTheDocument()
    expect(screen.getByText('Email delivery')).toBeInTheDocument()
    const headings = screen.getAllByRole('heading').map(h => h.textContent)
    expect(headings.indexOf('Choose your audience')).toBeGreaterThan(-1)
    expect(headings.indexOf('Choose your audience')).toBeLessThan(headings.indexOf('Connect your sending account'))
    expect(screen.getByRole('heading', { name: 'Your first broadcast' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Connect your sending account' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Build an audience with permission' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Compose and test' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Review and send or schedule' })).toBeInTheDocument()
  })
  it('distinguishes location coverage and marketing permission', () => {
    render(<FAQ />)
    expect(screen.getByText(/new forms created in the editor start with automatic IP enrichment on/i)).toBeInTheDocument()
    expect(screen.getByText(/missing coordinates cannot match a radius/i)).toBeInTheDocument()
    expect(screen.getByText(/eligibility is not a promise of delivery/i)).toBeInTheDocument()
  })
  it('provides a main content target and actual documentation links', () => {
    render(<MemoryRouter initialEntries={['/docs']}><Routes><Route path="/docs" element={<DocsLayout />}><Route index element={<DocsIntro />} /></Route></Routes></MemoryRouter>)
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
    expect(screen.getAllByRole('link', { name: /quickstart/i }).some(link => link.getAttribute('href') === '/docs/quickstart')).toBe(true)
    expect(screen.getByRole('link', { name: 'Explore the sample workspace' })).toHaveAttribute('href', '/demo')
  })
})
