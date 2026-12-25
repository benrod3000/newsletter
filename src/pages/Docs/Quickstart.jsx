import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function Quickstart() {
  useEffect(() => { document.title = 'Quickstart | Veloce' }, [])
  return (
    <article className="space-y-7">
      <header className="space-y-3">
        <h1 className="text-4xl font-heading tracking-tight">Your first broadcast</h1>
        <p className="text-base text-neutral-600">I like to start with one question. If you’re announcing a second show in LA, who actually needs that email?</p>
      </header>
      <Step number={1} title="Create your workspace">
        <p><Link to="/signup" className="text-brutal-green underline">Create an account</Link> or explore the <Link to="/demo" className="text-brutal-green underline">interactive demo</Link> first. The demo uses fictional contacts and never sends email. You can try it without connecting a provider.</p>
      </Step>
      <Step number={2} title="Build an audience with permission">
        <p>Already have a list? Choose <strong>Import CSV</strong> in <strong>Getting started</strong> or open <strong>Contacts</strong>. Pick your file to preview it in your browser. Check for repeated addresses, invalid emails and columns Veloce will skip before you import.</p>
        <p>Only add people you have permission to email. Starting from scratch? Use <strong>Capture Forms</strong> to collect signups from your website. An address on file is not necessarily eligible for email.</p>
        <p>Check confirmation, marketing permission and suppression separately. A CSV import or single opt-in signup can mark someone as confirmed without verifying their inbox. Asking for a download or leaving feedback doesn’t sign someone up for unrelated broadcasts.</p>
      </Step>
      <Step number={3} title="Choose your audience">
        <p>For the LA show, open the radius filter in Contacts, pick the venue, set a distance and apply the filter. Save the matches as a list. A saved filter lets you run the search again. A list keeps the contacts you added. Anyone missing coordinates falls outside this search.</p>
      </Step>
      <Step number={4} title="Connect your sending account">
        <p>If you own the workspace, choose <strong>Review sending setup</strong> in <strong>Getting started</strong> to open <strong>Email delivery</strong>. You can also open <strong>Settings</strong>, select <strong>Identity &amp; sending</strong>, find <strong>Email delivery</strong>, and choose Resend, SendGrid or Amazon SES. Verify your sender with your provider, enter restricted sending credentials, save, and use <strong>Test Provider</strong>. Approval can take time. If you’re an editor, ask the workspace owner to handle this step.</p>
        <p><Link to="/docs/setup" className="text-brutal-green underline">Provider setup guide</Link></p>
      </Step>
      <Step number={5} title="Compose and test">
        <p>Open <strong>Broadcasts</strong> and create a draft. Choose the audience, write the subject and content, and save. Select <strong>Review &amp; Send</strong>, preview the message, then send a test to an address you control. Unlike the demo, a workspace test can send real email through your provider. Open it on your phone and try the links.</p>
      </Step>
      <Step number={6} title="Review and send or schedule">
        <p>Check recipient eligibility and the current count. Confirm your send timing, including the time zone when scheduling. Review the test and audience again if your draft or count changes. Eligibility may change before delivery.</p>
        <p>Still waiting for the email? Check the broadcast status and delivery reports before you try again. You could send it twice.</p>
      </Step>
      <Step number={7} title="Learn from the results">
        <p>In <strong>Analytics</strong>, compare opens and clicks by hour. You can also check new contacts and form activity. Automated tools can open emails and click links. A reported send doesn’t tell you whether the email landed in the inbox.</p>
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
