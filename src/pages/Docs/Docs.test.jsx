import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Quickstart from './Quickstart'
import Changelog from './Changelog'
import { CHANGELOG } from '../../data/changelog'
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
  it('keeps the demo breakdown and the saved list example in the guide', () => {
    render(<MemoryRouter><DocsIntro /><Quickstart /></MemoryRouter>)
    expect(screen.getByRole('link',{name:'Try the 25-mile example'})).toHaveAttribute('href','/demo')
    expect(screen.getByRole('link',{name:'private CSV analyzer'})).toHaveAttribute('href','/audience-discovery.html')
    expect(screen.getByText(/90 of 200 distinct addresses/)).toBeInTheDocument()
    expect(screen.getByText('Collect signups at the merch table')).toBeVisible()
    expect(screen.getByText('See what your Instagram bio brings in')).toBeVisible()
    expect(screen.getByText('180 are inside the circle.')).toBeInTheDocument()
    expect(screen.getByText('144 qualify for email.')).toBeInTheDocument()
    expect(screen.getByText(/The two groups of 36 are different/)).toBeInTheDocument()
    expect(screen.getByText(/guest list you printed on Monday/)).toBeInTheDocument()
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

describe('release archive', () => {
  it('groups every date once without dropping any updates', () => {
    const { container } = render(<Changelog />)
    const days = container.querySelectorAll('details')
    expect(days).toHaveLength(new Set(CHANGELOG.map(entry => entry.date)).size)
    expect(days[0].open).toBe(true)
    expect(days[1].open).toBe(false)
    expect(container.querySelectorAll('h3')).toHaveLength(CHANGELOG.flatMap(entry => entry.items).length)
  })
  it('searches descriptions and combines month and search filters', () => {
    const { container } = render(<Changelog />)
    const search = screen.getByRole('searchbox')
    fireEvent.change(search, { target: { value: '  BANDWIDTH  ' } })
    expect(screen.getByRole('heading',{ name: /see how much bandwidth/i })).toBeVisible()
    fireEvent.change(screen.getByRole('combobox'), {target:{value:'September 2026'}})
    expect(container.querySelectorAll('details').length).toBeGreaterThan(0)
    fireEvent.change(search, { target: { value: 'testing the ticket link' } })
    expect(screen.getByRole('status')).toHaveTextContent('No matching updates')
    fireEvent.click(screen.getByRole('button', {name:'Clear filters'}))
    expect(search).toHaveValue('')
    fireEvent.change(search, {target:{value:'testing the ticket link'}})
    expect(screen.getByRole('heading', {name:'Why can I email 144 of my 200 contacts?'})).toBeVisible()
  })
})
