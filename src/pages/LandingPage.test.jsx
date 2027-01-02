import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import LandingPage from './LandingPage'

// Exercise the interactive examples with fictional data. Keep the public copy
// honest about delivery, supported providers and which channels are available.
function CurrentPath() {
  const { pathname, search } = useLocation()
  return <span data-testid="destination">{pathname}{search}</span>
}

function renderPage() {
  return render(<MemoryRouter><LandingPage /><CurrentPath /></MemoryRouter>)
}

describe('LandingPage', () => {
  it('dismisses the phone menu with Escape and returns focus to its trigger', () => {
    renderPage()
    const button = screen.getByRole('button', { name: 'Open menu' })
    fireEvent.click(button)
    const drawer = document.getElementById('mobile-navigation')
    const link = drawer.querySelector('a')
    link.focus()
    fireEvent.keyDown(link, { key: 'Escape' })
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(drawer).not.toBeInTheDocument()
  })

  it('recalculates eligible fans and unique clickers with the LA radius', () => {
    renderPage()
    const presale = within(screen.getByRole('region', { name: 'Who gets the presale code?' }))
    expect(presale.getByText(/200 fictional contacts/i)).toBeInTheDocument()
    expect(presale.getByRole('img', { name: /fictional contacts/i })).toBeInTheDocument()
    const slider = presale.getByRole('slider', { name: 'Radius' })
    const totals = () => within(presale.getByRole('status')).getAllByRole('definition').map(el => el.textContent)
    expect(slider).toHaveValue('25')
    expect(totals()).toEqual(['180', '144', '36'])
    expect(presale.getByText(/36 of 144 eligible fans clicked/)).toBeInTheDocument()
    fireEvent.change(slider, { target: { value: '10' } })
    expect(slider).toHaveAttribute('aria-valuetext', '10 miles')
    expect(totals()).toEqual(['68', '48', '12'])
    expect(presale.getByText(/12 of 48 eligible fans clicked/)).toBeInTheDocument()
    expect(presale.getByRole('link')).toHaveAttribute('href', '/demo?radius=10')
    fireEvent.change(slider, { target: { value: '1' } })
    expect(slider).toHaveAttribute('aria-valuetext', '1 mile')
    expect(screen.queryByText(/simulated views|account lockout/i)).toBeNull()
  })

  it('reveals eligibility rules on demand and keeps a single setup guide', () => {
    const { container } = renderPage()
    const summary = screen.getByText('Why are some contacts excluded?')
    expect(summary.parentElement.open).toBe(false)
    fireEvent.click(summary)
    expect(summary.parentElement.open).toBe(true)
    expect(summary.parentElement).toContainElement(screen.getByText('Unreachable'))
    expect(container.querySelectorAll('#workflow h3')).toHaveLength(4)
  })

  it('labels illustrative data and filters example contacts without a backend', () => {
    renderPage()
    fireEvent.click(screen.getByText('See the four sample contacts'))
    expect(screen.getByText('sam@example.com')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: /email-eligible only/i }))
    expect(screen.queryByText('sam@example.com')).not.toBeInTheDocument()
    expect(screen.getByText('dana@example.com')).toBeInTheDocument()
  })
  it('mounts and renders the headline', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 1, name: /stop renting your audience/i })).toBeInTheDocument()
  })

  it('states the product thesis above the fold', () => {
    renderPage()
    expect(
      screen.getByText(/collect contacts, understand your audience and send emails that matter to them/i)
    ).toBeInTheDocument()
  })

  it('asks the who, why and when questions', () => {
    renderPage()
    expect(screen.getByText(/who is actually in my audience/i)).toBeInTheDocument()
    expect(screen.getByText(/why can i contact this person/i)).toBeInTheDocument()
    expect(screen.getByText(/when does it make sense to reach out/i)).toBeInTheDocument()
  })

  it('shows all three reachability states', () => {
    renderPage()
    expect(screen.getAllByText('Reachable').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/^pending$/i)[0]).toBeInTheDocument()
    expect(screen.getByText('Unreachable')).toBeInTheDocument()
    expect(screen.getByText(/confirmed status, marketing permission and no suppression/i)).toBeInTheDocument()
  })

  it('distinguishes signup from inbox verification and keeps the sample in sync', () => {
    renderPage()
    expect(screen.getByText(/without verifying who controls the inbox/i)).toBeInTheDocument()
    expect(screen.queryByText(/confirmed their email address/i)).toBeNull()
    expect(screen.getByText('2 of 4 contacts eligible for email')).toBeInTheDocument()
    fireEvent.click(screen.getByText('See the four sample contacts'))
    fireEvent.click(screen.getByRole('checkbox', { name: /email-eligible only/i }))
    expect(screen.getAllByText('ben@example.com')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Simulate unsubscribe' }))
    expect(screen.getByText('1 of 4 contacts eligible for email')).toBeInTheDocument()
    expect(screen.getByText('144')).toBeInTheDocument()
    expect(screen.getByText('Unsubscribed from marketing emails')).toBeInTheDocument()
    expect(screen.getByText('Withdrawn')).toBeInTheDocument()
    expect(screen.getAllByText('ben@example.com')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Reset example' }))
    expect(screen.getByText('2 of 4 contacts eligible for email')).toBeInTheDocument()
    expect(screen.queryByText('Unsubscribed from marketing emails')).toBeNull()
    expect(screen.getAllByText('ben@example.com')).toHaveLength(2)
  })

  it('opens the demo with the selected radius from both the hero and navigation', () => {
    renderPage()
    const nav = within(screen.getByRole('navigation', { name: 'Main navigation' }))
    expect(nav.getByRole('link', { name: 'Demo' })).toHaveAttribute('href', '/demo')
    fireEvent.change(screen.getByRole('slider'), { target: { value: '10' } })
    expect(nav.getByRole('link', { name: 'Demo' })).toHaveAttribute('href', '/demo?radius=10')
    const hero = screen.getAllByRole('button', { name: /explore the demo/i })[0]
    expect(hero).toHaveAttribute('data-veloce-button', 'primary')
    fireEvent.click(hero)
    expect(screen.getByTestId('destination')).toHaveTextContent('/demo?radius=10')
  })

  it('exports four fictional rows including suppression after the sample opt-out', () => {
    renderPage()
    const link = screen.getByRole('link', { name: /download the four sample contacts/i })
    const rows = () => decodeURIComponent(link.getAttribute('href').split(',')[1]).trim().split('\r\n').map(row => row.split(','))
    expect(link).toHaveAttribute('download', 'veloce-sample-contacts.csv')
    expect(rows()).toHaveLength(5)
    expect(rows().every(row => row.length === 17)).toBe(true)
    expect(rows().slice(1).every(row => row[0].endsWith('@example.com'))).toBe(true)
    expect(rows()[1].slice(13, 16)).toEqual(['true', 'true', 'confirmed'])
    fireEvent.click(screen.getByRole('button', { name: 'Simulate unsubscribe' }))
    expect(rows()[1].slice(13, 16)).toEqual(['false', 'false', 'suppressed'])
    expect(rows()[3][15]).toBe('pending')
    expect(rows()[4][15]).toBe('suppressed')
    fireEvent.click(screen.getByRole('button', { name: 'Reset example' }))
    expect(rows()[1][15]).toBe('confirmed')
  })

  it('lists only providers that exist', () => {
    renderPage()
    for (const real of ['Resend', 'Amazon SES', 'SendGrid']) {
      expect(screen.getByText(real)).toBeInTheDocument()
    }
  })

  it('does not advertise integrations that have no implementation', () => {
    const { container } = renderPage()
    const text = container.textContent
    for (const fake of ['Zapier', 'WordPress', 'Shopify', 'Custom API', 'Webhook']) {
      expect(text).not.toMatch(new RegExp(fake, 'i'))
    }
  })

  // index.html is not rendered by these tests, and the SMS/RCS overclaim was
  // removed from the page body before anyone noticed it was still in the meta
  // description - which is the copy that actually reaches search results and
  // social cards. Second time this claim has had to be walked back, so it is
  // pinned here rather than left to review.
  it('does not claim SMS or RCS in the page metadata', () => {
    // Bare relative path on purpose: import.meta.url is an http URL under
    // jsdom, and process.cwd() is not in the browser globals lint runs with.
    // Vitest's working directory is the project root.
    const html = readFileSync('index.html', 'utf8')
    const meta = html.slice(0, html.indexOf('</head>'))
    expect(meta).not.toMatch(/\bSMS\b/i)
    expect(meta).not.toMatch(/\bRCS\b/i)
  })

  it('keeps unavailable channels and roadmap claims off the homepage', () => {
    const { container } = renderPage()
    expect(container.textContent).not.toMatch(/\bSMS\b|\bRCS\b|next on the roadmap/i)
  })

  it('shows how to collect contacts before connecting a sending provider', () => {
    const { container } = renderPage()
    expect(Array.from(container.querySelectorAll('#workflow h3'), h => h.textContent))
      .toEqual(['Collect', 'Choose your audience', 'Connect', 'Send'])
    expect(screen.getByText(/you only need an email provider when you’re ready to send/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /check your csv privately/i })).toHaveAttribute('href', '/audience-discovery.html')
  })

  it('keeps account creation within reach from the header, hero and closing section', () => {
    renderPage()
    const signup = screen.getAllByRole('button', { name: /create free account/i })
    expect(signup.length).toBeGreaterThan(0)
    expect(signup.length).toBeLessThanOrEqual(3)
  })

  it('shows a sample signup and click history without accepting real submissions', () => {
    renderPage()
    expect(screen.getByText('Original signup')).toBeInTheDocument()
    expect(screen.getByText('Opted in to email tracking')).toBeInTheDocument()
    expect(screen.getByText('Ticket link click recorded')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('button', { name: /\bsubscribe\b/i })).toBeNull()
  })

  it('uses one wording for the account CTA and one for the demo', () => {
    renderPage()
    expect(screen.getAllByRole('button', { name: /^create free account$/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /^explore the demo$/i }).length).toBeGreaterThan(0)
    // The old second phrasing must not come back alongside it.
    expect(screen.queryByRole('button', { name: /see the live demo/i })).toBeNull()
  })
})
