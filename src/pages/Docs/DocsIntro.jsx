import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function DocsIntro() {
  useEffect(() => { document.title = 'Documentation | Veloce' }, [])
  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-600">Product guide</p>
        <h1 className="text-4xl font-heading tracking-tight">Documentation</h1>
        <p className="text-base text-neutral-600 leading-relaxed">Own your contacts, understand permission and location, and send newsletters through your own email provider.</p>
      </header>
      <div className="grid sm:grid-cols-2 gap-3">
        {[
          { title: 'Quickstart', desc: 'Connect a provider, collect opted-in contacts, and review your first broadcast.', to: '/docs/quickstart' },
          { title: 'Setup guide', desc: 'Configure your sender, credentials and capture forms.', to: '/docs/setup' },
          { title: 'Security & privacy', desc: 'Understand account access, consent, suppression and data management.', to: '/docs/security' },
          { title: 'FAQ', desc: 'Answers about eligibility, geographic targeting and reporting.', to: '/docs/faq' },
        ].map(card => (
          <Link key={card.to} to={card.to} className="border border-neutral-200 bg-white p-5 hover:border-brutal-green focus-visible:outline-2 focus-visible:outline-offset-2 transition block">
            <h2 className="text-lg font-semibold">{card.title}</h2>
            <p className="text-sm text-neutral-600 mt-2 leading-relaxed">{card.desc}</p>
          </Link>
        ))}
      </div>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">The workflow</h2>
        <dl className="divide-y divide-neutral-200 border-y border-neutral-200">
          {[
            ['Contacts', 'Import or collect contacts with permission. Review recorded consent, confirmation, suppression and engagement.'],
            ['Geographic targeting', 'Filter contacts with stored coordinates by radius; save matching contacts as a list. Location data may be missing or approximate.'],
            ['Capture forms', 'Create embeddable signup, download, RSVP, coupon or feedback forms. Customize the layout and choose whether location collection is enabled.'],
            ['Broadcasts', 'Write a draft, send a test, review eligible recipients, and send or schedule through your connected email provider.'],
            ['Analytics', 'Review contact growth and recorded opens, clicks and form activity. These metrics do not guarantee human attention or inbox delivery.'],
            ['Newsletter archive', 'Publish a newsletter to a public URL when you choose to share it.'],
          ].map(([title, desc]) => <div key={title} className="py-4 space-y-1"><dt className="font-semibold">{title}</dt><dd className="text-sm text-neutral-600 leading-relaxed">{desc}</dd></div>)}
        </dl>
      </section>
      <section className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">Your sending account</h2>
        <p className="text-sm text-neutral-600 leading-relaxed">Connect Resend, SendGrid or Amazon SES with your own credentials. Provider charges and sending limits apply. A configured provider does not replace consent or sender verification.</p>
        <Link to="/demo" className="inline-block text-sm font-semibold text-brutal-green underline underline-offset-4">Explore the sample workspace</Link>
      </section>
    </article>
  )
}
