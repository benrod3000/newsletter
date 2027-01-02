import { useEffect } from 'react'

const faqs = [
  { q: 'Why does my list have 180 contacts when the broadcast shows 144?', a: 'In the LA demo, 180 people are inside the circle. Of those, 36 don’t qualify for email. They can stay on the list while the broadcast targets the 144 eligible contacts.' },
  { q: 'Will a new signup join my saved radius list automatically?', a: 'Saving the results of a radius search creates a list of those matches. A fan who signs up tomorrow can appear when you run the filter again. Add them to the list if you want them included. Check the list again before a scheduled broadcast starts.' },
  { q: 'Can I add someone to a saved click list?', a: 'No. A click list starts with the contacts who passed that review. If Maya clicks tomorrow, run a fresh review and save a new list to include her if she qualifies. If she later turns off tracking, she leaves the click list but can still get ordinary emails she signed up for.' },
  { q: 'Why did the review change if the count is still six?', a: 'Maya changed her email address and Sam just clicked. You still have six matches, but you’d be emailing a different group. Check Lists for the name you chose, then use Refresh click audience to review the current matches. Reviews expire after 10 minutes.' },
  { q: 'What does “Save unconfirmed” mean?', a: 'The list may have saved even though the confirmation never reached you. Check Lists for the name you chose before trying again. If the list is missing, refresh the review and check the count before saving again.' },
  { q: 'How much does Veloce cost?', a: 'Veloce is free to start. You connect your own email provider and are responsible for its sending charges, limits and account requirements. Check your provider for its current pricing.' },
  { q: 'Which email providers can I connect?', a: 'Resend, SendGrid and Amazon SES. Verify your sender and use credentials restricted to sending. Test your provider configuration before sending a broadcast.' },
  { q: 'Can I import my existing contacts?', a: 'Yes. Open Contacts and import a CSV. Only import addresses you have permission to contact. Review consent and confirmation status before sending.' },
  { q: 'Does confirmed mean the inbox was verified?', a: 'No. Confirmed is a contact status. Capture Forms use single opt-in, and an operator can mark imported contacts confirmed. Neither action proves the person controls the inbox. Check the permission record separately.' },
  { q: 'What does email-eligible mean?', a: 'The confirmed email audience requires an address with confirmed status, marketing consent, and no suppression. Eligibility is not a promise of delivery, and a specific broadcast may include fewer recipients.' },
  { q: 'How does geographic targeting work?', a: 'Radius filters match stored coordinates. Missing coordinates cannot match a radius and approximate coordinates may not represent an exact address. Overlapping circles represent a union of matching contacts. Save a matching selection as a list before using it for a broadcast.' },
  { q: 'Why are there fewer download emails than form submissions?', a: 'Say your form has 18 requests for a live recording. One fan asked twice, so both requests count. Recent download emails shows up to 10 requests still linked to current contacts. If you remove a fan, their request can stay in the total. Signing up again doesn’t restore the old link. If only four of the 10 have email status, the other six have unknown outcomes. Choose Open signal or Download click to filter these 10. A click can show up even if the mail app blocked images.' },
  { q: 'Did someone open the file email I sent?', a: 'In Capture Forms, find the form and open Recent download emails. You can also open a contact and look under Form submissions. Say someone requests a résumé at 9 AM. Provider accepted at 9:01 means the provider took the email. If they allowed measurement, an open signal at 9:05 means an image loaded. A click means the link was followed. Mail software can do both automatically. Not measured and No signal yet both leave the question of whether someone read the email open.' },
  { q: 'Do capture forms collect location automatically?', a: 'New forms created in the editor start with automatic IP enrichment on. On submission, the form records available IP-derived location; sharing device coordinates requires visitor permission. Operators can disable enrichment and existing form settings are preserved. Postal information is separate from inferred coordinates.' },
  { q: 'Is a form submission permission to send marketing email?', a: 'Not necessarily. Collecting feedback, delivering a download or registering someone for an event is different from obtaining marketing consent. Review the form settings and recorded permission.' },
  { q: 'Can I send SMS messages?', a: 'Not currently. SMS sending is disabled. RCS is not available.' },
  { q: 'What happens when someone unsubscribes?', a: 'Suppression and consent are checked before dispatch. Suppressed addresses are excluded from eligible email audiences. A separate deletion request should be handled through the contact data controls.' },
  { q: 'Why do some analytics say Not measured?', a: 'Imagine you sell out a show but the door scanner breaks. You can’t use the scan report to say nobody came. In Veloce, “Not measured” means there isn’t a usable figure. Zero means the report recorded none. Automated opens and clicks can affect recorded rates.' },
  { q: 'Can I export my data?', a: 'You can export contact records as CSV. Review the available export fields and protect downloaded personal information.' },
  { q: 'Does Veloce guarantee compliance?', a: 'No software alone guarantees legal compliance. Veloce provides consent tracking, suppression and contact data controls. Workspace operators remain responsible for lawful data collection, use and retention.' },
]

export default function FAQ() {
  useEffect(() => { document.title = 'FAQ | Veloce' }, [])
  return (
    <article className="space-y-6">
      <h1 className="text-4xl font-heading tracking-tight">Frequently asked questions</h1>
      <div className="divide-y divide-neutral-200 border-y border-neutral-200">
        {faqs.map(faq => (
          <details key={faq.q} className="group py-4">
            <summary className="font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2">{faq.q}</summary>
            <p className="text-sm text-neutral-600 mt-3 leading-relaxed">{faq.a}</p>
          </details>
        ))}
      </div>
    </article>
  )
}
