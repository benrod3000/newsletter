import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LandingPage from './LandingPage'

/**
 * A render test, not a snapshot.
 *
 * The build catches syntax and missing imports; it does not catch a page that
 * throws on mount, and this page has no other automated coverage. The content
 * assertions below are deliberately about the two rules this page keeps
 * breaking rather than about wording:
 *
 *   1. It must not advertise capabilities that do not exist. Zapier, WordPress,
 *      Shopify, a custom API and webhooks were all listed as integrations with
 *      zero code behind them in either repo.
 *   2. SMS and RCS are built but switched off (SMS_ENABLED is false, the backend
 *      returns 503), so they may appear as roadmap and never as available.
 *
 * Both were shipped claims at one point, alongside fabricated metrics and
 * testimonials that had to be removed. See the notes in ./LandingPage/data.js.
 */

function renderPage() {
  return render(<MemoryRouter><LandingPage /></MemoryRouter>)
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

  it('keeps both reach figures together at the base breakpoint', () => {
    renderPage()
    const comparison = screen.getByText('Social post').parentElement.parentElement
    expect(comparison).toHaveClass('grid', 'grid-cols-2')
    expect(comparison).toContainElement(screen.getByText('Your email list'))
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
    expect(screen.getByText(/sample workspace/i, { selector: 'span' })).toBeInTheDocument()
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
      screen.getByText(/own your contacts. understand your audience. control how you reach them/i)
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
    // "Reachable" also labels rows in the hero mockup and the evidence card,
    // which is the point: the state shown in the product is the one explained here.
    expect(screen.getAllByText('Reachable').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/^pending$/i)[0]).toBeInTheDocument()
    expect(screen.getByText('Unreachable')).toBeInTheDocument()
    expect(screen.getByText(/confirmed status, marketing permission and no suppression/i)).toBeInTheDocument()
  })

  it('distinguishes signup from inbox verification and keeps the sample in sync', () => {
    renderPage()
    expect(screen.getByText(/without verifying who controls the inbox/i)).toBeInTheDocument()
    expect(screen.queryByText(/confirmed their email address/i)).toBeNull()
    expect(screen.getAllByText('8,642')).toHaveLength(2)
    fireEvent.click(screen.getByRole('checkbox', { name: /email-eligible only/i }))
    expect(screen.getAllByText('ben@example.com')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Simulate unsubscribe' }))
    expect(screen.getAllByText('8,641')).toHaveLength(2)
    expect(screen.getByText(/8,641 of 10,310/)).toBeInTheDocument()
    expect(screen.getByText('Unsubscribed from marketing emails')).toBeInTheDocument()
    expect(screen.getByText('Withdrawn')).toBeInTheDocument()
    expect(screen.getAllByText('ben@example.com')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Reset example' }))
    expect(screen.getAllByText('8,642')).toHaveLength(2)
    expect(screen.queryByText('Unsubscribed from marketing emails')).toBeNull()
    expect(screen.getAllByText('ben@example.com')).toHaveLength(2)
  })

  it('changes social views independently and restores the chosen reach after lockout', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: /second night in LA.*presale code/i })).toBeInTheDocument()
    const slider = screen.getByRole('slider', { name: 'Simulated post reach' })
    const toggle = screen.getByRole('switch', { name: 'Simulate account lockout' })
    expect(screen.getByText('500')).toBeInTheDocument()
    fireEvent.change(slider, { target: { value: '33' } })
    expect(screen.getByText('3,300')).toBeInTheDocument()
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    expect(slider).toBeDisabled()
    expect(screen.getByText('0')).toBeInTheDocument()
    expect(screen.getAllByText('8,642')).toHaveLength(2)
    fireEvent.click(toggle)
    expect(slider).toBeEnabled()
    expect(screen.getByText('3,300')).toBeInTheDocument()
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

  it('presents SMS and RCS as roadmap, never as available', () => {
    const { container } = renderPage()
    expect(container.textContent).toMatch(/next on the roadmap/i)
    // The only SMS/RCS mentions must sit inside the roadmap block.
    const roadmap = screen.getByText(/next on the roadmap/i).parentElement
    expect(roadmap.textContent).toMatch(/SMS/)
    expect(roadmap.textContent).toMatch(/RCS/)
    const outside = container.textContent.replace(roadmap.textContent, '')
    expect(outside).not.toMatch(/\bSMS\b/)
    expect(outside).not.toMatch(/\bRCS\b/)
  })

  it('offers one primary call to action, repeated rather than competing', () => {
    renderPage()
    const signup = screen.getAllByRole('button', { name: /create free account/i })
    expect(signup.length).toBeGreaterThan(0)
    expect(signup.length).toBeLessThanOrEqual(3)
  })

  // Removed in the final refinement pass: it read as documentation and its
  // submit button competed with the closing call to action, which is the one
  // thing the bottom of the page is for. The widget itself is unaffected and
  // still served at /w/:id.
  it('does not carry the capture-form walkthrough', () => {
    const { container } = renderPage()
    expect(container.textContent).not.toMatch(/this is a capture form/i)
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
