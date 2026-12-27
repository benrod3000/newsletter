import { useEffect } from 'react'

export default function Security() {
  useEffect(() => { document.title = 'Security | Veloce' }, [])
  return (
    <article className="space-y-6">
      <h1 className="text-3xl font-heading uppercase tracking-tight leading-none">Security & Privacy</h1>
      <div className="h-1 w-16 bg-brutal-yellow border-2 border-brutal-fg" />

      <Section title="Data Protection">
        <ul className="text-sm text-brutal-fg/70 space-y-2">
          <li><strong>Encryption at rest</strong>: Subscriber records are stored in Supabase PostgreSQL. Review the hosting provider's security documentation for infrastructure protections.</li>
          <li><strong>Encryption in transit</strong>: Use HTTPS when accessing the application and its API.</li>
          <li><strong>Password security</strong>: Passwords are hashed with PBKDF2 before storage. Do not share your password or provider credentials.</li>
          <li><strong>JWT authentication</strong>: Authenticated workspace routes use signed session tokens; public routes such as signup forms and unsubscribe links have separate access controls.</li>
        </ul>
      </Section>

      <Section title="Multi-Tenant Isolation">
        <p className="text-sm text-brutal-fg/70">Workspace routes check authentication and permissions and use workspace-scoped database access. Account roles limit which operations are available.</p>
      </Section>

      <Section title="Rate Limiting">
        <p className="text-sm text-brutal-fg/70">Authentication endpoints have rate-limiting protections when configured.</p>
      </Section>

      <Section title="Sending Limits">
        <p className="text-sm text-brutal-fg/70">Workspaces have configurable monthly sending limits to prevent abuse. Contact us to adjust your limits.</p>
      </Section>

      <Section title="Email Compliance">
        <p className="text-sm text-brutal-fg/70">Marketing broadcasts use unsubscribe and sender identification mechanisms. Operators are responsible for verifying the content and required disclosures:</p>
        <ul className="text-sm text-brutal-fg/70 space-y-1 list-disc list-inside">
          <li><strong>One-click unsubscribe</strong>: List-Unsubscribe headers where supported by the sending path</li>
          <li><strong>Unsubscribe link</strong>: Token-based, works without authentication</li>
          <li><strong>Sender identification</strong>: Clear from name and address</li>
          <li><strong>Required disclosures</strong>: Review your message for applicable sender and physical-address requirements before sending.</li>
        </ul>
      </Section>

      <Section title="GDPR & Privacy">
        <p className="text-sm text-brutal-fg/70">Subscribers can request data export or deletion at any time. Workspace operators can manage subscriber data using consent, export and deletion controls; these tools do not independently establish legal compliance. See our <a href="/privacy" className="text-brutal-green underline">Privacy Policy</a> for details.</p>
      </Section>

      <Section title="Location and consent">
        <p className="text-sm text-neutral-600">A fan signs up on the venue Wi-Fi in Los Angeles, then drives home to San Diego. The location recorded at signup is a clue about that moment. It doesn’t tell you where they live. For a hometown question, ask for their city directly.</p>
        <p className="text-sm text-neutral-600">New capture forms enable automatic IP enrichment by default, with an operator control to disable it. Published forms disclose collection to visitors. Approximate location may differ from actual location; precise browser coordinates require visitor permission. Suppression is checked before email dispatch. Review the recorded permission and collect only what you need.</p>
      </Section>

      <Section title="Audit Logging">
        <p className="text-sm text-brutal-fg/70">Audit logs record supported sensitive workspace actions, including contact exports and deletions. Review available records in Settings.</p>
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
