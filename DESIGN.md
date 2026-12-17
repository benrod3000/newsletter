# Veloce / Design principles

**Independent by design. Useful by default.**

The attitude of an independent record label, the precision of an audience intelligence tool, the clarity of a consumer product.

## Identity

- Keep the existing Veloce wordmark, condensed headline typography, sharp corners, yellow (#f5e642), green (#2b7657), black (#0a0a0a) and warm white.
- Use yellow for the primary next action; green for meaningful audience evidence or selection. Never rely on color alone.
- Let headlines and editorial composition carry the personality. Use normal sentence case for labels, explanations and errors. No unnecessary icons, decoration, gradients or animation.
- Reserve strong contrast and heavy borders for moments that deserve emphasis. Everyday work should be calm and readable.
- Keep "STOP RENTING YOUR AUDIENCE." as the core brand statement. Do not repeat slogans on every screen.
- Public copy is confident, understated and specific. Never use “wow” in customer-facing language or tell customers how impressed they should be. Demonstrate the value with useful actions and measured evidence. Avoid hype, unnecessary emojis and em dashes.

## Product rules

1. One clear purpose per screen. One primary next action. Start with the user's goal, not the implementation.
2. Prefer one genuinely useful signature moment over five decorative ones.
3. Reuse the existing workflow and data before inventing a new feature or navigation item.
4. Show what is measured, what is unavailable, and what is approximate. No invented scores or unsupported predictions.
5. Permission, privacy, export control, accessibility and review before sending are not optional.
6. A first-time user should understand the outcome without having to configure a provider first.
7. Start with mobile. Test keyboard access, readable type, long labels, loading, empty and failure states. Avoid horizontal page overflow.
8. No new paid services or dependencies unless there is a demonstrated need and explicit approval.

## Contact intelligence: accuracy over completeness

- Distinguish verified permissions, subscriber-declared information, recorded events, approximate location and team-assigned classifications. Source and freshness must be visible wherever the distinction matters.
- Never guess social profiles, age, gender, occupation or personal interests from an email address, location or username. Do not send contact identifiers to external enrichment services by default.
- Tags describe their evidence, not a person's identity or intent. Recorded opens and clicks can be automated; a missing event does not establish disinterest.
- Separate manual and automated tag ownership before reconciling expired automation results. Preserve historical tags with unknown origin; do not silently relabel or delete them.
- No tag may grant marketing permission, override suppression or replace the canonical audience eligibility check. Unknown evidence remains unknown.
- Prefer existing capture, contact and reporting workflows. External enrichment and new data collection require a demonstrated need, a privacy review and explicit approval.

## Signature experiences

These are design directions, not commitments to build new modules.

- **Audience Atlas:** make existing geographic targeting and market comparison a coherent map-first experience.
- **Audience Passport:** bring existing audience health, Blueprint and Media Kit evidence together. Do not invent another audience score or duplicate dashboard.
- **Audience Receipt:** show the existing selection and eligibility evidence in a concise, useful summary. No public sharing of personal data by default.
- **Capture:** begin with what someone wants to accomplish, while keeping recognizable form types, explicit permission and the existing review flow.

Only develop one signature prototype at a time. Prove the simplest useful version before extending it to the rest of the product. A new branded name does not require a new route.

## Review before expanding

- Does it look and sound like Veloce, rather than a generic dashboard?
- Can someone understand it in five seconds and act without instruction?
- Does it answer a real question or reduce work?
- Is every product claim supported by real evidence?
- Can a control, step or explanation be removed without compromising safety?
- Does it preserve mobile usability and existing behavior?

First reference screen: Capture Forms. Review its purpose-led setup on a real phone before applying its treatment elsewhere. Keep development changes grouped and verify CI before a deliberate preview. Do not claim visual validation from component tests alone.
