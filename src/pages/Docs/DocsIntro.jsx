import { useEffect } from 'react'
import { Link } from 'react-router-dom'

export default function DocsIntro() {
  useEffect(() => { document.title = 'Documentation | Veloce' }, [])
  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-neutral-600">Product guide</p>
        <h1 className="text-4xl font-heading tracking-tight">Documentation</h1>
        <p className="text-base text-neutral-600 leading-relaxed">Say you’ve added a second show in LA. Who’s close enough to go, and who can you email about it? Start with your list or try the demo with fictional contacts.</p>
      </header>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Three ways to start</h2>
        <div className="space-y-2 text-sm leading-relaxed">
          <h3 className="text-base font-semibold">Pick a city for a presale</h3>
          <p>Open the <a className="text-brutal-green underline" href="/audience-discovery.html">private CSV analyzer</a> and choose <strong>See an LA sample report</strong>. You’ll see Los Angeles on 90 of 200 distinct addresses. That’s a good reason to check LA first. It doesn’t mean you can email 90 people.</p>
          <p>City labels are like the city printed on a return address. A radius needs a point on the map. Check how many contacts have coordinates before you draw a circle.</p>
        </div>
        <div className="space-y-2 text-sm leading-relaxed">
          <h3 className="text-base font-semibold">Collect signups at the merch table</h3>
          <p>In Capture Forms, make a newsletter signup called “LA merch table.” Try “Email me when you announce another LA show.” Put the form on your site and point a QR code at that page. Scan the printed sign with your phone and finish a signup before doors open.</p>
        </div>
        <div className="space-y-2 text-sm leading-relaxed">
          <h3 className="text-base font-semibold">See what your Instagram bio brings in</h3>
          <p>Use a second form called “Instagram bio” on its own page. Link to that page from your bio and use the same invitation. Compare the two forms over the same week. If the table got 12 submissions and Instagram got 30, Instagram brought in more submissions. You’d need visitor counts to compare conversion rates.</p>
        </div>
        <Link to="/docs/setup" className="inline-block text-sm font-semibold text-brutal-green underline">Set up a capture form</Link>
      </section>
      <section className="border-l-4 border-brutal-yellow pl-5 space-y-3">
        <h2 className="text-xl font-semibold">Why can I email 144 of my 200 contacts?</h2>
        <p className="text-sm leading-relaxed">The presale demo uses a separate set of 200 fictional contacts. It doesn’t import your CSV. Set the radius to 25 miles and leave the location source on <strong>All mapped locations</strong>.</p>
        <ol className="space-y-2 text-sm leading-relaxed list-decimal pl-5">
          <li><strong>180 are inside the circle.</strong> The other 20 have no coordinates. You don’t know how far away they are.</li>
          <li><strong>144 qualify for email.</strong> The other 36 are inside the circle but don’t meet the email requirements.</li>
          <li><strong>Review this audience</strong> opens the sample presale for those 144. For a smaller first round, check <strong>Only fans who clicked</strong> before reviewing. You’ll get 36 recipients.</li>
        </ol>
        <p className="text-sm leading-relaxed">The two groups of 36 are different. One group can’t receive the email. The other is part of the 144 who can, like fans on the guest list who also raised their hands. Analytics shows 39 fans who clicked across all locations, including three without a saved location.</p>
        <Link to="/demo" className="inline-block text-sm font-semibold text-brutal-green underline underline-offset-4">Try the 25-mile example</Link>
      </section>
      <div className="grid sm:grid-cols-2 gap-3">
        {[
          { title: 'Quickstart', desc: 'Pick your audience, send yourself a test and review your first broadcast.', to: '/docs/quickstart' },
          { title: 'Setup guide', desc: 'Connect your email provider and set up a signup form.', to: '/docs/setup' },
          { title: 'Security & privacy', desc: 'Check who has access, how opt-outs work and what happens to contact data.', to: '/docs/security' },
          { title: 'FAQ', desc: 'Why is the email count smaller than the list? How does the map work?', to: '/docs/faq' },
        ].map(card => (
          <Link key={card.to} to={card.to} className="border border-neutral-200 bg-white p-5 hover:border-brutal-green focus-visible:outline-2 focus-visible:outline-offset-2 transition block">
            <h2 className="text-lg font-semibold">{card.title}</h2>
            <p className="text-sm text-neutral-600 mt-2 leading-relaxed">{card.desc}</p>
          </Link>
        ))}
      </div>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold tracking-tight">Where to find things</h2>
        <dl className="divide-y divide-neutral-200 border-y border-neutral-200">
          {[
            ['Contacts', 'Bring in a list you have permission to email. Open a contact to check their signup status, consent, suppression and recent activity.'],
            ['Geographic targeting', 'Pick a spot on the map, set a radius and save the matches as a list. Some locations are estimates. Contacts without coordinates won’t show up in the circle.'],
            ['Capture forms', 'Put a signup, download, RSVP, coupon or feedback form on your site. Choose the layout and whether to collect location data.'],
            ['Broadcasts', 'Write a draft, send a test, review eligible recipients, and send or schedule through your connected email provider.'],
            ['Analytics', 'See when people sign up and when opens and clicks are recorded. Automated activity can count too. These numbers can’t tell you for sure who read an email or where it landed.'],
            ['Newsletter archive', 'Publish a newsletter to a public URL when you choose to share it.'],
          ].map(([title, desc]) => <div key={title} className="py-4 space-y-1"><dt className="font-semibold">{title}</dt><dd className="text-sm text-neutral-600 leading-relaxed">{desc}</dd></div>)}
        </dl>
      </section>
      <section className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">Your sending account</h2>
        <p className="text-sm text-neutral-600 leading-relaxed">You can try the demo without a sending account. When you’re ready to send, connect your own Resend, SendGrid or Amazon SES account. Your provider’s rates and limits apply. You’ll still need a verified sender and permission to email your contacts.</p>
        <Link to="/demo" className="inline-block text-sm font-semibold text-brutal-green underline underline-offset-4">Explore the sample workspace</Link>
      </section>
    </article>
  )
}
