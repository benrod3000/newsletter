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
        <p>Try a presale rehearsal in Audience Lens. At 25 miles, 144 fans qualify. Check <strong>Only fans who clicked</strong>, then choose <strong>Review this audience</strong>. You should see 36 sample recipients. A click is a clue about interest. It never gives you permission to email someone.</p>
      </Step>
      <Step number={2} title="Build an audience with permission">
        <p>Using Squarespace? Check <strong>I use Squarespace</strong> at signup to start with Capture Forms. Already signed in? Choose <strong>Embed → Install on Squarespace</strong> on an active form. Add a Button block beside your show dates, label it “Get presale alerts” and paste the hosted link under Attach Link → URL. Open the published page signed out to check where the button takes you.</p>
        <p>Putting a signup on a WordPress tour page? Open your active form and choose <strong>Install on WordPress</strong>. If you can upload plugins, download the test ZIP and paste your hosted link into the Veloce Form block. Otherwise, add a Button labeled “Get tour dates” and point it at the same link.</p>
        <p>Already have a list? Choose <strong>Import CSV</strong> in <strong>Getting started</strong> or open <strong>Contacts</strong>. Pick your file to preview it in your browser. Check for repeated addresses, invalid emails and columns Veloce will skip before you import.</p>
        <p>Only add people you have permission to email. Starting from scratch? Use <strong>Capture Forms</strong> to collect signups from your website. An address on file is not necessarily eligible for email.</p>
        <p>Using the same form on your site and in an Instagram Story? Choose <strong>Embed</strong> and leave <strong>Label submissions as Website</strong> checked for your site. For the story, choose <strong>Instagram Story</strong> under Link placement and use <strong>Copy link</strong>. The label works like a sticker on a flyer. It travels with the link if someone forwards it. Replace old embed code to label future submissions.</p>
        <p>Check confirmation, marketing permission and suppression separately. A CSV import or single opt-in signup can mark someone as confirmed without verifying their inbox. Asking for a download or leaving feedback doesn’t sign someone up for unrelated broadcasts.</p>
        <p>Offering a file? If the delivery email is late, a visitor can choose <strong>Didn’t get the email?</strong> when a download link is available. If the file won’t open inside Instagram, <strong>Copy download link</strong> lets them take it to Safari or Chrome. Copying keeps the original expiration date. It doesn’t send another email.</p>
      </Step>
      <Step number={3} title="Choose your audience">
        <p>Open <strong>Contacts</strong>, center the radius on the venue and apply a 25-mile filter. Check both numbers. In the demo, 180 contacts match and 144 qualify for email. A missing location means we can’t place that person on the map.</p>
        <p>Think of a saved filter as the question “Who’s near the venue today?” A list is the guest list you printed on Monday. If Maya signs up on Tuesday, running the filter again can find her. You’d still have to add her to Monday’s list.</p>
        <p>Want to follow up with people who clicked? As an owner or editor, leave search, status and date filters clear. In <strong>Audience Receipt</strong>, check <strong>Only contacts who clicked</strong>. Veloce checks up to three of your latest sent emails with a send date. If 48 people nearby can get an email and 12 of them clicked, you can save those 12. Someone who clicked twice still gets one spot on the list. The Contacts table keeps showing everyone in the area.</p>
        <p>Give the click list a name, save it within 10 minutes and choose <strong>Write a follow-up</strong>. A click on any link counts, including automated clicks. Only contacts with tracking permission qualify. Saving the list sends nothing.</p>
        <p>For the full area instead, leave the box unchecked. Choose <strong>Create list from these</strong>, name it <strong>LA second night</strong> and save. If your sending account is ready, choose <strong>Write a broadcast</strong> and skip to step 5. Otherwise, finish setup first. The list keeps every match, including people who can’t receive email.</p>
      </Step>
      <Step number={4} title="Connect your sending account">
        <p>If you own the workspace, choose <strong>Review sending setup</strong> in <strong>Getting started</strong> or open <strong>Settings</strong>, select <strong>Identity &amp; sending</strong>, find <strong>Email delivery</strong>, and choose Resend, SendGrid or Amazon SES. Verify your sender with your provider, enter restricted sending credentials, save, and use <strong>Test Provider</strong>. Approval can take time. If you’re an editor, ask the workspace owner to handle this step.</p>
        <p><Link to="/docs/setup" className="text-brutal-green underline">Provider setup guide</Link></p>
      </Step>
      <Step number={5} title="Compose and test">
        <p>If the editor isn’t open yet, start a draft in <strong>Broadcasts</strong>. Check that the audience is the list you saved, such as <strong>LA second night</strong> or your click list. Give fans the date, time zone, code and ticket link.</p>
        <blockquote className="border-l-4 border-brutal-yellow pl-4 space-y-1"><p className="font-semibold">We added a second night in LA</p><p>You get first dibs. Use code SECONDLA at 10 a.m. Pacific this Friday for our second Los Angeles show.</p></blockquote>
        <p>Replace the sample details with your own and add the ticket link. Save your draft. Select <strong>Review &amp; Send</strong>, preview the message, then send a test to an address you control. Unlike the demo, a workspace test can send real email through your provider. Open it on your phone and try the links.</p>
      </Step>
      <Step number={6} title="Review and send or schedule">
        <p>Check recipient eligibility and the current count. Confirm your send timing, including the time zone when scheduling. Review the test and audience again if your draft or count changes. The scheduler checks the list when processing starts. If you add Maya to your LA second night list before then and she qualifies, she can receive the email. If she unsubscribes before processing starts, she won’t.</p>
        <p>Still waiting for the email? Check the broadcast status and delivery reports before you try again. You could send it twice.</p>
      </Step>
      <Step number={7} title="Learn from the results">
        <p>Think of a ticket link click as a visit to the box office. You still need the ticket report to know someone bought a seat. In <strong>Analytics</strong>, compare clicks by hour and check the time zone. You can also check new contacts and form activity. Automated tools can open emails and click links. A reported send doesn’t tell you whether the email landed in the inbox.</p>
      </Step>
      <Step number={8} title="Optional: Save a follow-up list">
        <p>Say your LA email gets 12 clicks. Think of the tally at a club door. If someone steps outside and comes back in, the counter goes up again. You still have one person on the guest list.</p>
        <p>As an owner or editor, go to <strong>Analytics</strong>, open the sent email under <strong>Top broadcasts</strong> and choose <strong>Review click audience</strong>. This checks clicks across the email, so a click on the merch link can count too.</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Three clicks were repeats and one had no contact ID. That leaves eight contacts to check.</li>
          <li>One changed email addresses and another turned off tracking. The other six passed the checks.</li>
        </ul>
        <p>Under <strong>New list name</strong>, enter <strong>LA second night follow-up</strong>. Choose <strong>Save 6 to a new list</strong> within 10 minutes. You’ll find it in <strong>Lists</strong>. Saving sends no email.</p>
        <p>Choose <strong>Write a follow-up</strong> to open a blank email with that list selected. If six people were on your list and one has since unsubscribed, check the current eligible count before you save the draft. Opening the editor doesn’t save or send anything.</p>
        <p>Say Maya clicks after you save the list but before your follow-up goes out. She won’t join that list. To include later clicks, run a fresh review, save a new list and select it in your draft. If someone turns off tracking, they leave the click list. <Link to="/docs/faq" className="text-brutal-green underline">What if the save is unconfirmed or the count changes?</Link></p>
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
