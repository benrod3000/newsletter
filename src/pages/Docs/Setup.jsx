import { useEffect } from 'react'

export default function Setup() {
  useEffect(() => { document.title = 'Setup Guide | Veloce' }, [])
  return (
    <article className="space-y-6">
      <h1 className="text-3xl font-heading uppercase tracking-tight leading-none">Setup Guide</h1>
      <div className="h-1 w-16 bg-brutal-yellow border-2 border-brutal-fg" />
      <p className="text-sm text-brutal-fg/70">Configure your workspace with Resend, SendGrid or Amazon SES. You bring your own credentials and your provider's current pricing and limits apply.</p>

      <Section title="What goes where?">
        <p>Think of Veloce as your mailing desk. You pick the guest list and write the invitation here. Your email provider carries it. The sender address is the return address on the envelope.</p>
        <p>For a fictional venue called The Marquee, fans might see <strong>The Marquee</strong> as the sender name and <strong>shows@example.com</strong> as the address. Use your own verified address. Pick one provider below.</p>
        <p>There are two tests. <strong>Test Provider</strong> checks the connection. A test from <strong>Review &amp; Send</strong> lets you open the actual draft on your phone. Check the sender, tap the ticket link and make sure it opens the right night.</p>
      </Section>

      <Section title="Resend">
        <p>Verify your sender in Resend and create a sending-access key. Check Resend for current pricing and sending limits.</p>
        <ol className="text-sm text-brutal-fg/70 space-y-2 list-decimal list-inside">
          <li>Create an account at <a href="https://resend.com" className="text-brutal-green underline" target="_blank" rel="noopener">resend.com</a></li>
          <li>Add and verify your sending domain in the Resend dashboard</li>
          <li>Create an API key with <strong>Sending access</strong> only (it starts with <strong>re_</strong>)</li>
          <li>In Veloce, go to Settings → Identity &amp; sending → Email delivery and select Resend</li>
          <li>Paste your API key and save</li>
        </ol>
        <p className="text-sm text-brutal-fg/70 mt-2">
          A Sending-access key cannot read your contacts or change your account, which is all Veloce needs it to do.
        </p>
      </Section>

      <Section title="SendGrid">
        <p>Use your own SendGrid account with a verified sender and a restricted Mail Send key. Check SendGrid for current account requirements and pricing.</p>
        <ol className="text-sm text-brutal-fg/70 space-y-2 list-decimal list-inside">
          <li>Create a SendGrid account at <a href="https://sendgrid.com" className="text-brutal-green underline" target="_blank" rel="noopener">sendgrid.com</a></li>
          <li>Go to Settings → API Keys → Create API Key</li>
          <li>Choose <strong>Restricted Access</strong> and enable only <strong>Mail Send</strong>. Leave every other permission off.</li>
          <li>Copy the API key (it starts with <strong>SG.</strong>)</li>
          <li>In Veloce, go to Settings → Identity &amp; sending → Email delivery and select SendGrid</li>
          <li>Paste your API key and save</li>
        </ol>
        <p className="text-sm text-brutal-fg/70 mt-2">
          Do not use a Full Access key. Full Access can read your contacts, alter your account and billing, and create further keys - none of which is needed to send a campaign. Restricted Access with Mail Send is the whole job.
        </p>
      </Section>

      <Section title="Amazon SES">
        <p>Requires an AWS account, a verified sender identity in your chosen region, and appropriate sending access. SES sandbox limits and production access may require additional setup.</p>
        <ol className="text-sm text-brutal-fg/70 space-y-2 list-decimal list-inside">
          <li>Create an AWS account at <a href="https://aws.amazon.com" className="text-brutal-green underline" target="_blank" rel="noopener">aws.amazon.com</a></li>
          <li>Create a dedicated IAM user or use approved restricted credentials for this integration. Create an access key only when required for the integration.</li>
          <li>Attach an inline policy allowing only sending, rather than <strong>AmazonSESFullAccess</strong>:</li>
        </ol>
        <pre className="mt-2 overflow-x-auto border-3 border-brutal-fg bg-brutal-surface-dark/40 p-3 text-[11px] leading-relaxed">
{`{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["ses:SendEmail", "ses:SendRawEmail"],
    "Resource": "*"
  }]
}`}
        </pre>
        <ol className="text-sm text-brutal-fg/70 space-y-2 list-decimal list-inside mt-2" start={4}>
          <li>Copy the Access Key ID and Secret Access Key</li>
          <li>Go to SES → Verified Identities → verify your sending email</li>
          <li>In Veloce, go to Settings → Identity &amp; sending → Email delivery and select Amazon SES</li>
          <li>Enter your AWS credentials, region, and verified from-email</li>
        </ol>
        <p className="text-sm text-brutal-fg/70 mt-2">
          <strong>AmazonSESFullAccess</strong> additionally allows deleting verified identities, changing your sending configuration, and reading your send statistics. Grant only the sending permissions needed by your integration. Scope the policy to your verified identity when possible.
        </p>
      </Section>

      <Section title="Custom Domain">
        <p>Configure your sender name and email address in Settings. The address must be authorized by your provider. Save the configuration, then use Test Provider. Review your domain authentication in Deliverability.</p>
      </Section>

      <Section title="Capture form setup">
        <p>Imagine a QR code at the merch table. “Get a free live track” tells fans to expect a download. “Email me tour dates” asks for something different. Give fans a clear choice about future emails and try the form yourself before you print the code.</p>
        <ol className="text-sm text-brutal-fg/70 space-y-2 list-decimal list-inside">
          <li>Go to <strong>Capture Forms</strong></li>
          <li>Create a form and choose its type (newsletter signup, lead magnet, event RSVP, coupon or feedback)</li>
          <li>Customize the fields, wording and styling. Preview desktop and mobile layouts.</li>
          <li>Review automatic IP enrichment, enabled by default on new forms. Disable it when appropriate and ensure your privacy notice describes the collection. Device location sharing is optional. Review marketing permission separately from the requested download or feedback.</li>
          <li>Save the form, copy the embed code and paste it on your website. Test it with an address you control; published forms may create real contact records.</li>
        </ol>
      </Section>
    </article>
  )
}

function Section({ title, children }) {
  return (
    <div className="space-y-3">
      <h2 className="font-heading text-2xl uppercase tracking-wide">{title}</h2>
      <div className="h-px bg-brutal-fg/10" />
      {children}
    </div>
  )
}
