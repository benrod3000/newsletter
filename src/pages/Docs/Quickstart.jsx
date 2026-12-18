import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function Quickstart() {
  useEffect(() => { document.title = 'Quickstart | Veloce' }, [])
  return (
    <article className="space-y-7">
      <header className="space-y-3">
        <h1 className="text-4xl font-heading tracking-tight">Your first broadcast</h1>
        <p className="text-base text-neutral-600">Follow these steps when you are ready to send to an opted-in audience. Provider approval may take time.</p>
      </header>
      <Step number={1} title="Create your workspace">
        <p><Link to="/signup" className="text-brutal-green underline">Create an account</Link> or explore the <Link to="/demo" className="text-brutal-green underline">interactive demo</Link> with fictional data first.</p>
      </Step>
      <Step number={2} title="Connect your sending account">
        <p>Open <strong>Settings</strong>, find <strong>Email Provider</strong>, and choose Resend, SendGrid or Amazon SES. Verify your sender with your provider, enter restricted sending credentials, save, and use <strong>Test Provider</strong>.</p>
        <p><Link to="/docs/setup" className="text-brutal-green underline">Provider setup guide</Link></p>
      </Step>
      <Step number={3} title="Build an audience with permission">
        <p>In <strong>Contacts</strong>, import a CSV or add contacts you have permission to email. Alternatively, use <strong>Capture Forms</strong> to collect signups from your website. An address on file is not necessarily eligible for email.</p>
        <p>Review contact status, marketing consent and suppression separately. A single opt-in signup or CSV import can set confirmed status without verifying the inbox. Do not treat a request for a download or feedback as permission for unrelated future broadcasts.</p>
      </Step>
      <Step number={4} title="Choose your audience">
        <p>Create a list if you want to target a subset. For local outreach, open the radius filter in Contacts, choose an area, apply the selection and create a list. Saved filters can be reapplied; lists represent saved membership. Contacts without coordinates cannot match a radius.</p>
      </Step>
      <Step number={5} title="Compose and test">
        <p>Open <strong>Broadcasts</strong> and create a draft. Choose the audience, write the subject and content, and save. Select <strong>Review &amp; Send</strong>, preview the message, send a test to an address you control, and check that it renders correctly.</p>
      </Step>
      <Step number={6} title="Review and send or schedule">
        <p>Check recipient eligibility and the current count. Confirm your send timing, including the time zone when scheduling. Review the test and audience again if your draft or count changes. Eligibility may change before delivery.</p>
        <p>Do not retry a send simply because an email has not arrived. Check the broadcast status and delivery reports first.</p>
      </Step>
      <Step number={7} title="Learn from the results">
        <p>Open <strong>Analytics</strong> to view recorded engagement, new contacts and capture-form activity. Opens and clicks may include automated activity. A reported send does not establish inbox delivery.</p>
      </Step>
      <Link to="/dashboard" className="inline-block border border-brutal-fg bg-brutal-yellow px-4 py-2 text-sm font-semibold">Open your workspace</Link>
    </article>
  )
}

function Step({ number, title, children }) {
  return (
    <section className="border-l border-neutral-300 pl-5 space-y-2">
      <div className="flex items-center gap-3">
        <span className="w-8 h-8 border border-neutral-200 bg-brutal-yellow flex items-center justify-center font-semibold text-sm shrink-0" aria-hidden="true">{number}</span>
        <h2 className="text-lg font-semibold">{title}</h2>
      </div>
      <div className="text-sm text-neutral-600 leading-relaxed space-y-2">{children}</div>
    </section>
  )
}
