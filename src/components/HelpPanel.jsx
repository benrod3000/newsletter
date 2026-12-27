import { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { HelpCircle, ArrowRight } from 'lucide-react'

const PAGE_HELP = {
  '/dashboard': {
    title: 'Overview',
    what: 'See how many contacts you can email and how many have a saved location. Open Contacts to see who qualifies.',
    actions: [
      { label: 'View your contacts', path: '/dashboard/subscribers' },
      { label: 'Create a broadcast', path: '/dashboard/campaigns' },
    ],
    next: 'For a show announcement, start in Contacts and narrow the audience by location. Check the eligible count before drafting in Broadcasts.',
  },
  '/dashboard/subscribers': {
    title: 'Contacts',
    what: 'Your audience lives here. Review available contact details, permission and location evidence before targeting. Missing evidence stays unknown.',
    actions: [
      { label: 'Add a contact manually', tip: 'Click + Add Contact' },
      { label: 'Import from CSV', tip: 'Click Import CSV or press I' },
      { label: 'Find people near a location', tip: 'Open Audience Atlas, choose areas, then apply to Contacts. The Audience Receipt shows the applied results.' },
      { label: 'Search by email or name', tip: 'Type in the search box above the table' },
    ],
    next: 'Review consent and location evidence, compare applied geographic areas, or prepare a broadcast when ready.',
    nextPath: '/dashboard/campaigns',
  },
  '/dashboard/campaigns': {
    title: 'Broadcasts',
    what: 'Create and send broadcasts to your contacts. Open and click tracking is automatic. Retries with exponential backoff on transient failures.',
    actions: [
      { label: 'Start a new broadcast', tip: 'Click + New Broadcast' },
      { label: 'Send a test email', tip: 'Click the test button on any draft to preview before sending' },
      { label: 'Use merge tags', tip: 'Type {{first_name}} to personalize. Editor supports rich text, links, and images' },
    ],
    next: 'Broadcasts route through your email provider. Configure SendGrid or Resend in Settings.',
    nextPath: '/dashboard/settings',
  },
  '/dashboard/lists': {
    title: 'Lists',
    what: 'Groups you put contacts into. A contact stays in a list until you take them out, which makes lists the right tool for things that are not derivable from the data - beta testers, paying customers, people who asked for a specific thing.',
    actions: [
      { label: 'Create a new list', tip: 'Click + New List' },
      { label: 'Add contacts to a list', tip: 'Click a contact, use the detail panel' },
      { label: 'Want a group that updates itself?', tip: 'Filter on Contacts and save it - saved filters re-run every time' },
    ],
    next: 'Lists make your broadcasts more relevant. Try creating one for new contacts.',
  },
  '/dashboard/analytics': {
    title: 'Analytics',
    what: 'Review recorded broadcast activity, contact growth and coverage. Prepare printable audience reports and, with editing permission, media kits.',
    actions: [
      { label: 'Change date range', tip: 'Use the 7d / 14d / 30d / 90d buttons in the header' },
      { label: 'Prepare a report', tip: 'Open Reports & media kit inside Audience Passport when a complete reporting window is available' },
      { label: 'Recorded open times', tip: 'The heatmap shows when recorded opens cluster; it does not establish the best send time.' },
    ],
    next: 'Use the selected reporting window. Recorded engagement may include automated activity, and current audience counts are not historical measurements.',
  },
  '/dashboard/deliverability': {
    title: 'Deliverability',
    what: 'Monitor your email health. Check DNS records (SPF, DKIM, DMARC, MX), bounce rates, and spam complaint rates. Fix any issues to stay out of spam folders.',
    actions: [
      { label: 'View DNS health', tip: 'The DNS panel shows pass/warning/fail for each record type. Click to see the raw DNS value' },
      { label: 'Fix DNS issues', tip: 'Each failing record shows exactly what to add to your DNS. Copy the expected value and add it to your domain provider' },
      { label: 'Check bounce rate', tip: 'Review the bounce rate and investigate bounced addresses. Check suppression and the available cleanup controls in Settings.' },
      { label: 'Monitor complaints', tip: 'Google and Yahoo require complaint rates below 0.3%. Make your unsubscribe link easy to find' },
      { label: 'Check another domain', tip: 'Use the domain checker at the bottom to verify DNS for custom tracking domains or additional sender domains' },
    ],
    next: 'Good deliverability = more emails in inboxes. Check back here after making DNS changes to verify they took effect.',
  },
  '/dashboard/widgets': {
    title: 'Capture Forms',
    what: 'Embed a form on your website to grow your audience. Each form has its own link, embed code, and style settings.',
    actions: [
      { label: 'Create a form', tip: 'Click + New Form and choose what you want to accomplish. The familiar form types are shown beneath each purpose.' },
      { label: 'Pick fields to collect', tip: 'Choose contact fields and IP enrichment. Visitor-shared device location remains optional.' },
      { label: 'Get embed code', tip: 'After creating, click the embed button to copy the HTML snippet' },
      { label: 'Review Capture Intelligence', tip: 'Owners and editors can explore linked contacts and recorded location sources for a form' },
    ],
    next: 'Capture forms are the fastest way to grow your audience. Put one on your homepage.',
  },
  '/dashboard/media': {
    title: 'Media',
    what: 'Everything you have uploaded. A file here can be handed out by a capture form in exchange for an email address.',
    actions: [
      { label: 'Upload a file', tip: 'PDF, images, audio, epub, zip, Word, text or CSV, up to 10 MB each' },
      { label: 'Give one away', tip: 'Build a lead magnet capture form and pick the file there, instead of pasting a link to somewhere else' },
      { label: 'See what is in use', tip: 'Each file lists the capture forms handing it out. Those cannot be deleted until nothing points at them' },
      { label: 'Free up space', tip: 'Delete anything no form is using. The bar at the top shows how much room is left' },
    ],
    next: 'A file hosted here cannot break the way a shared Drive link can once its permissions change.',
  },
  '/dashboard/settings': {
    title: 'Settings',
    what: 'Configure your workspace. Set up your email provider, review saved automation definitions, and manage your team.',
    actions: [
      { label: 'Review automation availability', tip: 'Custom automations, background reminders and automatic cleanup are paused. Existing contacts and definitions are retained.' },
      { label: 'Add email provider', tip: 'Use SendGrid (free tier), Resend, or bring your own SES keys' },
      { label: 'Configure fallback provider', tip: 'Add a backup provider. Review provider health and configured fallback before sending.' },
      { label: 'Practice without sending', tip: 'Open the sample workspace from search. It uses fictional contacts and cannot send email. Opening it leaves workspace delivery settings unchanged.' },
      { label: 'Manage team', tip: 'Invite team members from the Team tab' },
      { label: 'Update branding', tip: 'Set your sender name and email in the Branding section' },
    ],
    next: 'Review automation activity, consent, and delivery settings regularly. Treat workspace broadcasts as live unless you have confirmed sandbox mode is enabled.',
  },
}

export default function HelpPanel() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const panelRef = useRef(null)
  const restoreFocusTo = useRef(null)

  // Match the current path to help config (longest prefix match)
  const help = Object.entries(PAGE_HELP).find(([path]) =>
    location.pathname === path || (path !== '/dashboard' && location.pathname.startsWith(path))
  )?.[1] || PAGE_HELP['/dashboard']

  useEffect(() => {
    const handler = () => setOpen((prev) => !prev)
    window.addEventListener('toggle-help-panel', handler)
    return () => window.removeEventListener('toggle-help-panel', handler)
  }, [])

  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
  useEffect(() => {
    if (open) setOpen(false)
  }, [location.pathname])
  /* eslint-enable */

  // Match the modal a11y contract used by ConfirmModal/PromptModal: focus the
  // panel on open, close on Escape, keep Tab inside the dialog, and restore
  // focus to the trigger on close.
  useEffect(() => {
    if (!open) return

    restoreFocusTo.current = document.activeElement
    panelRef.current?.focus()

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const focusable = panelRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      restoreFocusTo.current?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[5vh] sm:pt-[10vh]" onClick={() => setOpen(false)}>
      <div className="absolute inset-0 bg-brutal-fg/20" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-panel-title"
        tabIndex={-1}
        className="relative w-full max-w-md max-h-[85vh] overflow-y-auto border border-neutral-200 bg-white shadow-lg focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-neutral-200 bg-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle size={16} />
            <h2 id="help-panel-title" className="font-heading text-xl uppercase tracking-wide">Help</h2>
          </div>
          <button onClick={() => setOpen(false)} aria-label="Close help" className="text-brutal-fg font-bold text-lg leading-none">✕</button>
        </div>

        <div className="p-6 space-y-6">
          {/* What this page does */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-brutal-muted mb-1">{help.title}</h3>
            <p className="text-sm leading-relaxed">{help.what}</p>
          </div>

          {/* Common actions */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-brutal-muted mb-2">Common actions</h3>
            <div className="space-y-2">
              {help.actions.map((a, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-brutal-green font-bold mt-0.5">+</span>
                  <div>
                    <p className="text-sm font-bold">{a.label}</p>
                    {a.tip && <p className="text-[10px] text-brutal-muted uppercase tracking-wider">{a.tip}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* What to do next */}
          <div className="border-t-3 border-brutal-fg pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-brutal-muted mb-1">What next</h3>
            <p className="text-sm leading-relaxed mb-2">{help.next}</p>
            {help.nextPath && (
              <button
                onClick={() => { setOpen(false); navigate(help.nextPath) }}
                className="inline-flex items-center gap-1.5 px-4 py-2 border-3 border-brutal-fg bg-brutal-green text-white font-bold text-xs uppercase tracking-wider hover:shadow-brutal transition"
              >
                Go to {PAGE_HELP[help.nextPath]?.title || 'next page'} <ArrowRight size={14} />
              </button>
            )}
          </div>

          {/* Keyboard shortcut hint */}
          <p className="text-[10px] font-bold text-brutal-muted uppercase tracking-wider text-center pt-2 border-t border-brutal-fg/20">
            Press ? for keyboard shortcuts &nbsp;·&nbsp; Cmd+K to search
          </p>
        </div>
      </div>
    </div>
  )
}
