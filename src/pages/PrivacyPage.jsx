import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Btn from '../components/ui/Button'

export default function PrivacyPage() {
  useEffect(() => { document.title = 'Privacy Policy | Veloce' }, [])
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-brutal-bg text-brutal-fg flex flex-col">
      <div className="border-b-3 border-brutal-fg bg-white/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3">
          <Link to="/" className="font-heading text-2xl uppercase tracking-wider hover:text-brutal-green">Veloce</Link>
        </div>
      </div>
      <div className="flex-1 max-w-3xl mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-6">
        <h1 className="text-4xl font-heading uppercase tracking-tight">Privacy Policy</h1>
        <p className="text-sm text-brutal-muted">Updated January 1, 2027</p>
        <div className="space-y-4 text-sm leading-relaxed">
          <h2 className="font-heading text-2xl uppercase mt-8">1. Who We Are</h2>
          <p>Veloce is an email newsletter platform operated in California. This policy explains how we handle personal information when you use our platform, whether you are a workspace operator or a newsletter subscriber.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">2. Information We Collect</h2>
          <p><strong>Account information:</strong> When you create an account, we collect your email address and workspace name. Passwords are hashed and never stored in plain text. A welcome email is sent to your address after signup.</p>
          <p><strong>Subscriber information:</strong> When someone submits a capture form, we collect their email address and any configured fields they provide. When IP enrichment is enabled, we automatically collect the observed network IP address and available approximate geographic information, such as country, region, city, postal code, coordinates and time zone. Device location is shared only when the visitor chooses to provide it. IP location may be inaccurate and is not a verified home address. Marketing permission is separate from location collection.</p>
          <p><strong>Download emails</strong> · We record when you submit a request and whether the email provider accepts the message. If you choose to allow measurement for a one-time download, the sender can see when the email image first loads and when the download link is first followed. This choice applies only to that email and does not subscribe you to marketing. Leave the box unchecked to get the same file without measurement.</p>
          <p><strong>Email tracking:</strong> When a Capture Form subscribes a new contact to emails, the visitor can separately allow measurement of email opens, link clicks and download clicks. The checkbox starts unchecked. Submitting the form again does not change saved email or tracking choices. To turn off tracking while keeping your subscription, follow the unsubscribe link in an email and choose “Turn off tracking only.” Unsubscribing also turns off tracking. These actions preserve previously recorded activity.</p>
          <p><strong>Private Audience Discovery:</strong> The separate CSV analyzer processes selected files in the browser and does not transmit the file or results to Veloce. It does not load analytics or session replay SDKs. Normal hosting requests are still made when opening the page and loading its assets. Clear the analysis or close the page to discard its in-memory results. Downloaded reports remain on your device until you delete them.</p>
          <p><strong>Usage data:</strong> Email opens, link clicks, and campaign engagement metrics.</p>
          <p><strong>Device data:</strong> IP address, browser type, and operating system for analytics and abuse prevention.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">3. How We Use Information</h2>
          <ul className="list-disc list-inside space-y-1">
            <li>Deliver newsletters and manage subscriptions</li>
            <li>Enable SMS campaigns via Twilio, once that feature is available and the workspace operator has configured it</li>
            <li>Enable geo-targeted campaigns based on subscriber location</li>
            <li>Prevent abuse and enforce our terms</li>
            <li>Improve the platform</li>
          </ul>
          <p>We do not sell, rent, or share personal information with third parties for their own marketing purposes.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">4. California Privacy Rights (CCPA/CPRA)</h2>
          <p>If you are a California resident, you have the following rights under the California Consumer Privacy Act (CCPA) and California Privacy Rights Act (CPRA):</p>
          <ul className="list-disc list-inside space-y-1">
            <li><strong>Right to Know:</strong> Request disclosure of the categories and specific pieces of personal information we have collected about you.</li>
            <li><strong>Right to Delete:</strong> Request deletion of personal information we have collected, subject to certain exceptions.</li>
            <li><strong>Right to Correct:</strong> Request correction of inaccurate personal information.</li>
            <li><strong>Right to Opt-Out:</strong> We do not sell personal information, but you have the right to opt out of any future sale.</li>
            <li><strong>Right to Limit Use:</strong> We do not use sensitive personal information for purposes beyond those authorized.</li>
            <li><strong>Right to Non-Discrimination:</strong> We will not discriminate against you for exercising any of these rights.</li>
          </ul>
          <p>To exercise your California privacy rights, contact us at support@brod3000.com. We will verify your identity before processing your request. You may also designate an authorized agent to make a request on your behalf.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">5. Data Retention</h2>
          <p>We retain subscriber data until the workspace operator deletes it. Capture form submissions may retain the observed IP address, browser details, referring page and location information separately from the contact, including after the contact is removed. There is currently no automatic expiration for these submission records. Operators should limit retention to what is needed and respond to applicable privacy requests. When a subscriber unsubscribes, they are excluded from all further sending immediately, and we keep a suppression record of the address so that the opt-out continues to be honoured even if the address is imported again. Retaining that record is what allows us to guarantee the address is not mailed again; it is not used for any other purpose.</p>
          <p>Account data is retained until the account is deleted. On deletion, subscriber records and their associated activity are permanently removed within 30 days. A subscriber who wants erasure rather than suppression can request it, and the workspace operator can delete their record directly.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">6. Data Sharing</h2>
          <p>We share data only with:</p>
          <ul className="list-disc list-inside space-y-1">
          <li><strong>Supabase</strong> (database hosting), our infrastructure provider</li>
          <li><strong>Vercel</strong> (application hosting and IP-derived request location information)</li>
          <li><strong>Twilio</strong> // SMS message delivery, once that feature is available and enabled by the workspace operator</li>
          <li><strong>Resend, SendGrid, or AWS SES</strong>, your chosen email delivery provider</li>
          </ul>
          <p>We require all third parties to maintain appropriate data protection standards.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">7. SMS Messaging</h2>
          <p>SMS campaigns are not yet available, so no text messages are currently sent. Phone numbers are already collected, with explicit consent, through our widget forms and CSV import, and are stored so the feature can use them later. When sending is enabled, subscribers who gave a phone number and SMS consent may receive text messages via Twilio; standard message and data rates may apply, messages are only sent between 8am and 9pm in the subscriber's local time, and replying STOP opts out at any time. Carriers are not liable for delayed or undelivered messages.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">8. Cookies & Tracking</h2>
          <p>With tracking permission, Veloce uses a small image to measure email opens and signed links to measure clicks. Email software and forwarded messages can affect these counts. Turning off tracking prevents future Veloce email engagement recording without deleting prior activity. Widget forms use a single session cookie for spam prevention. We do not use third-party tracking cookies, advertising cookies, or cross-site tracking.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">9. Security</h2>
          <p>We implement reasonable security measures including encryption in transit (TLS 1.3), encryption at rest, PBKDF2 password hashing, JWT authentication, and rate limiting. No method of transmission over the internet is 100% secure.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">10. Your Choices</h2>
          <p>Subscribers can unsubscribe at any time using the link in every email. Workspace operators can export or delete subscriber data from the dashboard. You may request full account deletion by emailing support@brod3000.com.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">11. Changes to This Policy</h2>
          <p>We will notify workspace operators of material changes via email. Subscribers will be notified via the newsletter operator. Continued use after changes constitutes acceptance.</p>

          <h2 className="font-heading text-2xl uppercase mt-8">12. Contact</h2>
          <p>Privacy inquiries: support@brod3000.com<br />Veloce is operated in California, USA.<br />Response time: within 45 days as required by California law.</p>
        </div>
        <Btn variant="primary" size="lg" onClick={() => navigate('/')}>← Back to Home</Btn>
      </div>
    </div>
  )
}
