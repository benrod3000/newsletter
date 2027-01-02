import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useReveal, useScrollReveal, useTerminalReveal } from '../hooks/use-gsap.jsx'
import Btn from '../components/ui/Button'
import { Annotation, Section } from '../components/ux'
import { PRESALE_RADIUS } from '../components/AudienceLens'
import PresalePreview from './LandingPage/PresalePreview'
import SignupExample from './LandingPage/SignupExample'
import {
  NAV_ITEMS, FOOTER_LINKS,
  AUDIENCE_QUESTIONS, REACHABILITY_STATES, HOW_IT_WORKS, PROVIDERS,
} from './LandingPage/data'
import { Menu, X, ArrowRight } from 'lucide-react'

export default function LandingPage() {
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sampleOptOut, setSampleOptOut] = useState(false)
  const [radius, setRadius] = useState(PRESALE_RADIUS)
  const demoPath = radius === PRESALE_RADIUS ? '/demo' : '/demo?radius=' + radius
  const route = href => href === '/demo' ? demoPath : href
  const menuRef = useRef(null)
  const heroRef = useRef(null)

  useReveal(heroRef, { stagger: 0.08, y: 20 })
  useScrollReveal('.reveal-step', { stagger: 0.06, y: 20, start: 'top 92%' })
  useTerminalReveal('.annotation', { stagger: 0.08 })

  return (
    <>
      {/* ═══ STICKY NAV ═══ */}
      <nav onKeyDown={event => {
        if (mobileOpen && event.key === 'Escape') {
          setMobileOpen(false)
          menuRef.current?.focus()
        }
      }} className="sticky top-0 z-50 border-b-3 border-brutal-fg bg-white/95 backdrop-blur-sm" role="navigation" aria-label="Main navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between">
          <Link to="/" className="font-heading text-2xl uppercase tracking-wider leading-none hover:text-brutal-green transition-colors" aria-label="Veloce home">
            Veloce
            <span className="inline-block w-2 h-2 bg-brutal-green rounded-full ml-1.5 align-middle" aria-hidden="true" />
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => (
              <Link key={item.label} to={route(item.href)} onClick={(e) => { if (item.href.startsWith('/#')) { e.preventDefault(); document.getElementById(item.href.slice(2))?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth' }) } }} className="text-xs font-bold uppercase tracking-wider text-brutal-fg/60 hover:text-brutal-fg transition-colors">{item.label}</Link>
            ))}
            <span className="w-px h-5 bg-brutal-fg/15" aria-hidden="true" />
            <Link to="/login" className="text-xs font-bold uppercase tracking-wider text-brutal-muted hover:text-brutal-fg transition-colors">Sign In</Link>
            <Btn variant="primary" size="md" onClick={() => navigate('/signup')}>Create Free Account</Btn>
          </div>

          {/* Mobile hamburger */}
          <button ref={menuRef} onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden min-h-11 min-w-11 inline-flex items-center justify-center p-2 border-3 border-brutal-fg focus:outline-none focus:bg-brutal-yellow/20" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen} aria-controls="mobile-navigation">
            {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>

        {/* Mobile nav drawer. Capped and scrollable: it is a child of the sticky
            nav, so an uncapped drawer on a short landscape viewport pushed its
            own last item off screen with no way to reach it. */}
        {mobileOpen && (
          <div id="mobile-navigation" className="md:hidden border-t border-neutral-200 bg-brutal-bg px-4 py-2 space-y-1 max-h-[70vh] overflow-y-auto">
            {NAV_ITEMS.map((item) => (
              <Link key={item.label} to={route(item.href)} onClick={(e) => { setMobileOpen(false); if (item.href.startsWith('/#')) { e.preventDefault(); document.getElementById(item.href.slice(2))?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth' }) } }} className="flex min-h-11 items-center text-xs font-bold uppercase tracking-wider text-brutal-fg/70 hover:text-brutal-fg">{item.label}</Link>
            ))}
            <hr className="border-brutal-fg/15" />
            <Link to="/login" onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center text-xs font-bold uppercase tracking-wider text-brutal-muted hover:text-brutal-fg">Sign In</Link>
            <Btn variant="primary" size="md" fullWidth onClick={() => { navigate('/signup'); setMobileOpen(false) }}>Create Free Account</Btn>
          </div>
        )}
      </nav>

      <main id="main-content" tabIndex={-1} className="focus:outline-none">

        <Section padding="py-5 sm:py-9 lg:py-12" className="bg-white border-b-3 border-brutal-fg">
          <div className="grid gap-5 sm:gap-8 lg:gap-12 lg:grid-cols-2 items-center max-w-2xl lg:max-w-[76rem] mx-auto">
            <div ref={heroRef} className="min-w-0 flex flex-col gap-3 sm:gap-5 lg:gap-6">
              <p className="hidden sm:flex items-center gap-2.5 text-xs text-brutal-green font-bold uppercase tracking-wider">
                <span className="inline-block w-7 h-1 bg-brutal-green" aria-hidden="true" />
                Audience intelligence and email marketing
              </p>
              <h1 className="text-display text-[clamp(3rem,15vw,5.75rem)] lg:text-[clamp(4.25rem,8.5vw,7rem)] break-words">
                Stop Renting{' '}
                <span className="block text-brutal-green">Your Audience.</span>
              </h1>
              <p className="text-lg sm:text-2xl font-bold leading-tight max-w-lg">
                Know who they are. Where they are.{' '}<span className="inline-block">What they’re interested in.</span>
              </p>
              <p className="text-base sm:text-lg text-neutral-700 leading-snug sm:leading-relaxed max-w-lg">
                Collect contacts, understand your audience and send emails that matter to them.
              </p>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <Btn variant="primary" size="md" className="min-h-12 max-sm:px-2! max-sm:tracking-normal! grow sm:grow-0" onClick={() => navigate(demoPath)}>
                  Explore the demo <ArrowRight className="hidden sm:block" size={16} aria-hidden="true" />
                </Btn>
                <Btn variant="secondary" size="md" className="min-h-12 max-sm:px-2! max-sm:tracking-normal! grow sm:grow-0" onClick={() => navigate('/signup')}>
                  Create Free Account
                </Btn>
              </div>
              <p className="text-xs sm:text-sm text-neutral-600">Try the demo without an account. No emails are sent.</p>
            </div>
            <PresalePreview radius={radius} onRadiusChange={setRadius} demoPath={demoPath} />
          </div>
        </Section>

        <Section id="features" padding="py-9 sm:py-14" className="scroll-mt-20">
          <SignupExample optedOut={sampleOptOut} onToggle={() => setSampleOptOut(value => !value)} />
        </Section>

        <Section id="workflow" padding="py-10 sm:py-14" className="scroll-mt-20 border-t border-neutral-200 bg-white">
          <div className="max-w-6xl mx-auto flex flex-col gap-5">
            <h2 className="font-heading text-4xl sm:text-5xl uppercase leading-none">Ready to <span className="text-brutal-green">send?</span></h2>
            <p className="text-sm text-neutral-700">Collect signups for free. You only need an email provider when you’re ready to send. Your provider’s sending costs apply.</p>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((step) => (
                <div key={step.id} className="reveal-step space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-[0.25em] text-brutal-muted">{step.number}</p>
                  <div className="flex items-center gap-2">
                    <step.icon size={18} className="text-brutal-green shrink-0" aria-hidden="true" />
                    <h3 className="font-heading text-2xl uppercase tracking-tight leading-none">{step.title}</h3>
                  </div>
                  <p className="text-sm text-brutal-fg/70 leading-relaxed">{step.body}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-t border-neutral-300 pt-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-bold">
                {PROVIDERS.map(provider => <span key={provider}>{provider}</span>)}
              </div>
              <a href="/audience-discovery.html" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brutal-green underline underline-offset-4">
                Check your CSV privately. No upload. <ArrowRight size={15} aria-hidden="true"/>
              </a>
            </div>
          </div>
        </Section>

        <Section padding="py-8 sm:py-10" className="bg-brutal-bg border-t border-neutral-200">
          <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-6">
            <h2 className="font-heading text-4xl uppercase leading-none">Who can you <span className="text-brutal-green">email?</span></h2>
            <div className="divide-y divide-neutral-300">
              <details>
                <summary className="cursor-pointer py-3 text-sm font-bold">Why are some contacts excluded?</summary>
                <dl className="pb-4 space-y-3 text-sm">
                  {REACHABILITY_STATES.map(state => (
                    <div key={state.id}>
                      <dt className="font-bold">{state.label}</dt>
                      <dd>{state.detail}</dd>
                    </div>
                  ))}
                </dl>
              </details>
              {AUDIENCE_QUESTIONS.map(q => (
                <details key={q.id}>
                  <summary className="cursor-pointer py-3 text-sm font-bold">{q.question}</summary>
                  <p className="pb-4 text-sm leading-relaxed">{q.body}</p>
                </details>
              ))}
            </div>
          </div>
        </Section>

        <Section padding="py-10 sm:py-14" className="border-t border-neutral-200 bg-brutal-fg text-brutal-bg">
          <div className="text-center space-y-7 max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-5xl font-heading uppercase tracking-tight leading-none">
              You should be able to{' '}
              <span className="text-brutal-yellow">leave us, too.</span>
            </h2>
            <p className="text-sm sm:text-base opacity-70 leading-relaxed max-w-lg mx-auto">
              Export your contacts as a CSV, including marketing permission, tracking choices and suppression status. Keep opt-outs in place wherever you go.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 items-stretch sm:items-center">
              <Btn variant="primary" size="lg" icon={<ArrowRight size={16} />} onClick={() => navigate('/signup')}>
                Create Free Account
              </Btn>
              <Btn variant="ghostOnDark" size="lg" onClick={() => navigate(demoPath)}>
                Explore the demo
              </Btn>
            </div>
            <a className="inline-flex items-center min-h-11 text-sm font-bold underline underline-offset-4 text-brutal-yellow"
              href={sampleExport(sampleOptOut)} download="veloce-sample-contacts.csv">
              Download the four sample contacts (CSV)
            </a>
            <Annotation className="justify-center !text-brutal-bg/80">Bring your own Resend, SES or SendGrid · Provider sending costs apply</Annotation>
          </div>
        </Section>
      </main>

      {/* ═══ FOOTER ═══ */}
      <footer className="border-t border-neutral-200 bg-brutal-surface-dark/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 sm:gap-12">
            {/* Brand */}
            <div className="col-span-2 sm:col-span-1">
              <Link to="/" className="font-heading text-xl uppercase tracking-wider hover:text-brutal-green transition-colors">Veloce</Link>
              <p className="text-[10px] text-brutal-muted mt-2 leading-relaxed max-w-[180px]">
                The platform for businesses that want to own their audience instead of renting it.
              </p>
              <div className="flex items-center gap-3 mt-4">
                <a href="https://github.com/benrod3000" target="_blank" rel="noopener noreferrer" className="text-brutal-muted hover:text-brutal-fg transition-colors" aria-label="GitHub">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
                </a>
                <a href="https://twitter.com/benrod3000" target="_blank" rel="noopener noreferrer" className="text-brutal-muted hover:text-brutal-fg transition-colors" aria-label="Twitter">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                </a>
              </div>
            </div>

            {FOOTER_LINKS.map((group) => (
              <div key={group.heading}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-brutal-muted mb-3">{group.heading}</p>
                <ul className="space-y-2">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      {(link.href.startsWith('http') || link.href.startsWith('mailto:')) ? (
                        <a href={link.href} target="_blank" rel="noopener" className="text-xs font-bold text-brutal-muted hover:text-brutal-fg transition-colors flex items-center gap-1.5">
                          {link.label}
                        </a>
                      ) : link.href.startsWith('#') ? (
                        <a href={link.href} className="text-xs font-bold text-brutal-muted hover:text-brutal-fg transition-colors flex items-center gap-1.5">
                          {link.label}
                        </a>
                      ) : (
                        <Link to={route(link.href)} className="text-xs font-bold text-brutal-muted hover:text-brutal-fg transition-colors flex items-center gap-1.5">
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-10 pt-6 border-t-2 border-brutal-fg/10 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[10px] text-brutal-muted font-bold uppercase tracking-wider">
              &copy; {new Date().getFullYear()} Veloce. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </>
  )
}

// Fictional constants only. No visitor input or workspace data enters this download.
function sampleExport(optedOut) {
  const rows = [
    'email,first_name,last_name,phone_number,date_of_birth,country,region,city,timezone,locale,utm_source,utm_medium,utm_campaign,consent_email_marketing,consent_analytics_tracking,status,created_at',
    `ben@example.com,Ben,,,,US,CA,Los Angeles,America/Los_Angeles,en,,,,${!optedOut},${!optedOut},${optedOut ? 'suppressed' : 'confirmed'},2026-03-12T18:00:00.000Z`,
    'dana@example.com,Dana,,,,US,OR,Portland,America/Los_Angeles,en,,,,true,false,confirmed,2026-01-04T18:00:00.000Z',
    'sam@example.com,Sam,,,,US,CO,Denver,America/Denver,en,,,,false,false,pending,2026-08-28T18:00:00.000Z',
    'rae@example.com,Rae,,,,US,CA,Los Angeles,America/Los_Angeles,en,,,,false,false,suppressed,2026-03-20T18:00:00.000Z',
  ]
  return 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.join('\r\n') + '\r\n')
}
