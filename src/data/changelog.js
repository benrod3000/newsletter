/**
 * The changelog, newest first.
 *
 * This used to be a literal array inside Changelog.jsx, which is why it was
 * eight days stale: updating it meant editing a React component, so it only
 * happened when someone remembered. It is data, so it lives here now and the
 * page just renders it.
 *
 * Shape:
 *   { date: 'Month D, YYYY', items: [{ title, body, list?: string[] }] }
 *
 * Two rules worth keeping:
 *
 * 1. Write for someone using the product, not someone who wrote it. "You can
 *    now see how many people a broadcast will reach before sending it" - not
 *    "added count_campaign_recipients()".
 *
 * 2. Never edit or delete a past entry to reflect a later change. The July 25
 *    entry announces a template picker that no longer exists; the August 4 entry
 *    records its removal. A changelog that quietly rewrites itself is worth
 *    nothing to anyone trying to work out when their experience changed.
 *
 * Add an entry as part of shipping, not afterwards.
 */
export const CHANGELOG = [
    {
      date: "December 19, 2026",
      items: [
        {
          title: "Preview a form before installing it on your site",
          body: "Check fields and consent text before entering your website address. If only HTTPS or the www prefix differs, you can review a suggested correction that keeps the page path. Match my site now recognizes more WordPress and Squarespace buttons and font families, and refreshes when you switch between light and dark themes."
        },
        {
          title: "Return to Security after WordPress.com approval",
          body: "Where account linking is enabled, finish the connection in the same browser and Veloce session that started it. Settings shows whether your account is linked after you return."
        }
      ]
    },
    {
      date: "December 18, 2026",
      items: [
        {
          title: "Manage your WordPress.com identity",
          body: "Where enabled, link or unlink your WordPress.com account in Settings under Security. Use matching email addresses and confirm with your Veloce password or, for accounts without a password, a one-time email code. If you enabled two-factor authentication, enter your authenticator code too. This does not give Veloce access to your website."
        },
        {
          title: "Manage site approvals in Settings",
          body: "Owners can open Integrations to find a Capture Form, check its approved site and review pending verification. Where verification is enabled, cancel a replacement or revoke an approval. Brand imports still require review."
        },
        {
          title: "Preview your brand before your first broadcast",
          body: "Owners and editors with no broadcasts can compare a newsletter, signup form and hosted subscription page on the dashboard. Try your own headline, then open an unsaved draft in the matching editor. Newsletter drafts can include the selected logo. Review your content and settings before saving."
        },
        {
          title: "Start a broadcast with your brand",
          body: "In an empty new broadcast, preview an editable headline with your workspace colors and font. Optionally preview your workspace logo and a public featured image, with alt text for each. Choose Announcement, Event or Product to include your copy and a branded button, or insert just the headline. Later brand changes leave that headline as you designed it."
        },
        {
          title: "Review a logo from your website",
          body: "A successful installation check can suggest up to three logo images hosted on your approved site. Owners can check the address, preview an image and add it to the branding draft before saving. For logos hosted elsewhere, enter the logo URL in Settings."
        },
        {
          title: "Preview your workspace colors",
          body: "On approved sites, a successful installation check can show solid button and section colors. Signed-in owners can open the color preview directly from the check or paste the pair into Import site colors. The direct preview also approximates the section’s font and button corners. Choose colors alone or include typography and button corners. Owners can also adjust these preferences in Settings before saving. Try your brand colors on a sample newsletter and signup form in Settings. In Capture Forms, preview the saved style under Quick Themes and apply them to your draft. Published forms stay as they are until you save changes."
        },
        {
          title: "Choose how to install a Capture Form",
          body: "Choose Shopify, WordPress, Squarespace or another website, then copy the displayed embed code or a hosted form link. Preview the hosted form and link it to your site’s own button without changing DNS. Where verification is enabled, owners can approve one site per form using a DNS record and revoke it later. Reopen installation to finish verification within 15 minutes or cancel a pending change while keeping the approved site. Forms with an approved site can check the page address before copying matched code. Open the installation test to check the button color and corners on the published page without submitting the form."
        },
        {
          title: "Compare reach on your phone",
          body: "See post views and email eligibility side by side. Expand the contact rules when you need them, then follow one guide from signup to show night."
        },
        {
          title: "Which city would add more fans?",
          body: "In Next Stop, preview and save a local alert placement on a fictional product page. Switch between two sample storefronts, compare two sections and see the widget follow local styles or keep a custom button color. No Shopify store is connected. See interest and email eligibility by city, then review one city or a combined audience with overlapping fans counted once. No email is sent."
        },
        {
          title: "What if the venue changes?",
          body: "Try a fictional Los Angeles show on the homepage. Adjust post reach, simulate losing account access and see how email eligibility responds to an unsubscribe. Download four sample contacts to explore the CSV format."
        },
        {
          title: "Tracking permission today",
          body: "Audience Passport shows how many email-eligible contacts currently allow tracking. Analytics explains why historical open and click rates use all reported sends, including messages without tracking."
        },
        {
          title: "Preview retained form data",
          body: "Workspace owners can open Capture Forms and choose 30, 90, 180 or 365 days to count older submissions, including those without a linked contact. The preview shows counts only and leaves all records unchanged."
        },
        {
          title: "What confirmed means",
          body: "Contact details, imports and guides now explain how a signup or import can set confirmed status without verifying an inbox. Try a sample unsubscribe on the homepage to see how the eligible audience changes. The example leaves real contacts untouched."
        },
      ],
    },
    {
      date: "December 17, 2026",
      items: [
        {
          title: "Phone numbers and text permission",
          body: "While texting is off, Capture Forms can still collect a phone number without offering text updates. Older SMS-only forms display an unavailable notice. Repeat submissions preserve saved numbers and text preferences."
        },
        {
          title: "Clearer Capture Form confirmations",
          body: "Forms wait for a saved response and any required list membership before showing success. If the connection drops, retrying unchanged answers on the same open form avoids a second saved response or delivery. A saved download request and a confirmed email send are shown separately."
        },
        {
          title: "Choose email tracking separately",
          body: "Capture Forms that subscribe people to emails now show an optional tracking checkbox for new contacts. It starts unchecked. Repeat submissions leave saved email and tracking choices alone. The unsubscribe link in an email also lets you turn off tracking and keep your subscription.",
        },
        {
          title: "More private email links and browser views",
          body: "Browser copies of broadcasts now show a general version. Email clicks no longer change a contact’s saved location. New open, click and download activity requires tracking permission. Older email links still open, but no longer add activity. Reported counts may be lower.",
        },
        {
          title: "Older signup links and confirmations",
          body: "The old standalone signup page has closed. Use the publisher’s current Capture Form. Older confirmation emails now ask you to confirm explicitly. For a download promised through an old confirmation link, contact the publisher. Current Capture Forms still deliver requested files.",
        },
        {
          title: "Clearer scheduling and opt-out safeguards",
          body: "Scheduled broadcasts show the earliest time they are eligible for processing, not a promise of exact delivery. Explicit email unsubscribe now withdraws marketing permission even when a contact was already suppressed. Owner-only bulk list cleanup is paused to preserve existing contacts and opt-out history.",
        },
        {
          title: "Background automations paused for safety",
          body: "Custom automation creation and execution, automatic confirmation reminders, seven-day pending-contact removal and automatic cleanup are paused. Existing contacts, opt-outs, saved definitions and past activity are retained. Settings distinguishes paused workflows from recorded on-demand activity. Normal reviewed broadcasts, initial signup confirmations and requested capture-form deliveries remain separate.",
        },
        {
          title: "Contact activity without guesswork",
          body: "Contact cards separate saved labels from recent recorded open and click activity. Existing tags are retained; old automatic classifications are no longer refreshed. Recent activity is calculated on request when tracking permission permits, and does not establish a person's interests or intent.",
        },
        {
          title: "More reliable contact selections",
          body: "Contacts require an exact count before offering filtered actions. Creating a list from a filter refuses incomplete, duplicated or changing page totals, with a 25,000-contact limit. CSV export controls respect editing permissions. A changing audience is not a frozen snapshot.",
        },
        {
          title: "Get to the interactive demo faster",
          body: "A shorter introduction and compact mobile section selector put the audience experience first. All ten sample tools remain accessible, and the geographic example uses the Atlas presentation. Simulated broadcasts still require review and never send email.",
        },
        {
          title: "A calmer contact directory on phones",
          body: "Mobile contact rows prioritize names, email addresses, status and distance when applicable. Open the contact detail panel for additional actions instead of a row of destructive buttons. Workspace help now points to Atlas, the applied Audience Receipt and the Passport reporting panel.",
        },
        {
          title: "Find the signature audience experiences",
          body: "Command Center and workspace search now connect Capture Forms, Audience Atlas and Audience Passport using consistent names. Existing navigation and the sample contact passport remain intact.",
        },
        {
          title: "Audience Passport: your audience on record",
          body: "Analytics now opens with a concise current audience snapshot, including permission and recorded location coverage. Printable audience reports and partner media kits are grouped behind one optional report panel so they do not crowd the analytics view. Report scope, refresh safeguards and external sharing review remain intact. No new API or navigation item.",
        },
      ],
    },
    {
      date: "December 16, 2026",
      items: [
        {
          title: "Audience Receipt: review the applied contact selection",
          body: "See the actual contact filter count, selected areas and location source before creating a list or exporting. Draft map counts remain separate from applied contact results; loading and unavailable counts cannot trigger receipt actions. Exports from the receipt use the existing personal-data confirmation. No new navigation or API.",
        },
        {
          title: "Audience Atlas: a clearer geographic preview",
          body: "The existing Contacts map has a larger viewport and a focused audience summary, separating geographic matches from confirmed email eligibility. Only verified server counts appear in the summary; loading or unavailable evidence stays explicit. Apply the existing filter to act on your selection. No new service or navigation item.",
        },
        {
          title: "Start a capture form with a purpose",
          body: "Choose the result you want, from building a following to bringing people together. Familiar form types stay visible, and the existing setup, permission, design and review steps remain unchanged.",
        },
        {
          title: "A cleaner mobile capture form builder",
          body: "Compact step navigation, icon-based form types, lighter controls and accessible field errors. Public URLs are generated on publish, including forms with non-Latin names. Form editing and deletion are restricted to editing roles; deletion is separated from everyday actions and requires confirmation. Existing embedded forms are unchanged.",
        },
        {
          title: "Reporting release quality checks",
          body: "Media kit export approval is checked against the displayed evidence, and stale workspace requests are canceled on exit. Added regression coverage for refreshed evidence, viewer restrictions, blocked print windows and hidden-tab timing.",
        },
        {
          title: "Less background reporting traffic",
          body: "Analytics, live activity and deliverability refresh only while their tab is visible, wait for the current request before starting another, and cancel obsolete requests when leaving a page or changing scope. Returning to a stale tab refreshes its evidence. Deliverability no longer reuses a persisted workspace-only cache. Broadcast processing and delivery safeguards are unchanged.",
        },
        {
          title: "Find audience tools faster",
          body: "Workspace search now recognizes media kits, capture intelligence, market comparisons and the sample workspace. Search has a close button, keyboard focus containment and corrected contact navigation. Help and keyboard shortcut wording follow current workspace names, with compact mobile-friendly panels.",
        },
        {
          title: "A more focused workspace start",
          body: "New or not-yet-send-ready workspaces now have one audience-first guide instead of repeated setup cards. Explore fictional demo data, collect permission-based contacts, check email eligibility and configure sending when ready. Setup states distinguish recorded evidence from unknown information; no extra requests or automatic sends.",
        },
        {
          title: "A clearer path from collection to audience reporting",
          body: "The Command Center connects capture forms, geographic planning and audience reporting in one compact task area. Existing location-quality filters remain accessible, and capture editing links respect the workspace role.",
        },
        {
          title: "Audience media kits for partners and promoters",
          body: "Prepare a partner-facing printable audience introduction from Analytics or an applied market comparison. Choose a purpose, preview rounded-down audience and activity counts, and acknowledge external sharing before opening the PDF-ready document. Counts below 20 and narrow or small market cohorts are withheld. No public link or new report service.",
        },
        {
          title: "Printable capture and geographic audience evidence",
          body: "Save a form-level capture intelligence report or a deduplicated comparison of applied geographic markets as a browser PDF. Analytics reports now include recorded capture activity. Aggregate evidence only, with source and measurement caveats; no contact identifiers or external report services.",
        },
        {
          title: "Printable audience reports",
          body: "Prepare a Veloce-branded aggregate report from the selected Analytics window, with current audience coverage, recorded campaign activity and clear measurement caveats. Opens a separate printable document with no external resources or contact identifiers. Save as PDF using your browser; no server-side PDF service.",
        },
        {
          title: "Capture Intelligence for your collection forms",
          body: "Explore stored submissions, distinct current linked contacts, canonical email eligibility, usable coordinates and recorded submission location sources in a 7/30/90-day report. Aggregate only, with explicit unavailable states and no raw contact or IP data. These counts are not attributed acquisition or confirmation conversions.",
        },
        {
          title: "Clearer sending settings and workspace administration",
          body: "Sender identity, delivery configuration and branding have separate compact panels. Provider checks describe saved configuration without claiming verified delivery. Unsaved edits must be saved before testing, and stored SES keys use the same write-only controls as other providers. Automation cards avoid unverified schedule and performance claims.",
        },
        {
          title: "A clearer broadcast publishing workflow",
          body: "Broadcasts open in a compact card view. Sent broadcasts are read-only; scheduled broadcasts can be explicitly returned to draft for a fresh review. Improved editor spacing, narrow preview and mobile review steps keep the existing verified test, recipient recount and final acknowledgment safeguards.",
        },
        {
          title: "A more cohesive workspace navigation",
          body: "Navigation now follows Audience, Acquisition, Messaging, Reporting and Workspace workflows. Mobile search and help are available from the header, current section is visible, and shared workspace buttons use consistent restrained borders, typography and touch sizing. The public site and embedded form styling remain unchanged.",
        },
        {
          title: "Clearer geographic targeting workflow",
          body: "Area radius controls appear before the map. Draft edits are distinguished from applied contact filters, area controls are keyboard-accessible, and the apply action is explicit. Zero coordinates are supported in map markers. Mobile contact rows show confirmation status, with text health labels rather than emojis.",
        },
        {
          title: "Clearer optional device location controls",
          body: "Capture forms now distinguish device location ready to share from a completed submission, offer cancellation or removal before submitting, and ignore obsolete location callbacks. IP collection disclosure stays visible. Capture Forms also uses the compact dashboard rhythm.",
        },
        {
          title: "A more compact workspace on mobile",
          body: "Command Center and Analytics use tighter section spacing, consistent dashboard panels, compact metrics and a meaningful zero-growth state. Contacts now has pagination above the table, selectable 10/25/50 rows, page-local selection, and clearer approximate-distance labels. Existing filtering and data definitions remain intact.",
        },
        {
          title: "Plan a tour using your own audience",
          body: "After comparing multiple applied radius areas, add a temporary plan name and optional event dates. Review each stop\u0027s exact geographic and source-filtered contacts in a new tab, or download an aggregate tour plan. Counts reuse Audience Compare. Dates are planning notes only, never scheduled broadcasts.",
        },
        {
          title: "Compare geographic audiences in your workspace",
          body: "Apply multiple radius areas in Contacts to compare market counts, unique email-eligible contacts and overlap. Comparison honors the selected location source and never sums duplicate recipients. Clear unrelated filters before comparing. Preview results are aggregate only and are not authorization to send.",
        },
        {
          title: "Your audience command center",
          body: "The workspace home now brings actual contact totals, email eligibility and recorded coordinate coverage together, with direct links to geographic targeting and missing or unknown location evidence. Explicit links start a fresh filter rather than inheriting a saved radius. Provider readiness and recorded email engagement remain separate from audience eligibility.",
        },
        {
          title: "Private Audience Discovery",
          body: "Analyze your own CSV in a separate browser-only tool without creating an account or uploading contact data. See duplicate addresses, missing fields, supplied subscription-status labels and geographic coverage. Download an aggregate report without contact identifiers or locality labels. No external enrichment or verified-consent claims.",
        },
        {
          title: "Create a sample Audience Blueprint",
          body: "Choose a campaign goal, compare permission-aware geographic candidates, review location and permission gaps, and carry the exact selection into simulated broadcast review. Download an aggregate fictional report without contact identifiers. Runs locally with no additional services.",
        },
        {
          title: "Filter contacts by location source",
          body: "Distinguish IP-derived estimates, visitor-shared coordinates, mapped contacts with unknown sources, and missing coordinates. The source filter applies to Contacts, saved filters, radius counts and filtered exports. Background map markers remain workspace-wide. Invalid radius selections are rejected instead of silently broadening the audience.",
        },
        {
          title: "Explore Audience Passport and Audience Health",
          body: "Inspect sample contact acquisition, permission and location evidence. Compare transparent audience coverage metrics and open a matching contact profile directly from a data-quality cohort. Both views use the existing fictional demo audience with no external services.",
        },
        {
          title: "Plan a sample tour across multiple markets",
          body: "Tour Planner compares local email-eligible audiences across five fictional tour stops, reveals overlap, and carries one deduplicated selection into simulated broadcast review. Runs locally with no map API or real sends.",
        },
        {
          title: "Meet Audience Lens in the interactive demo",
          body: "Explore a fictional audience with local campaign presets, an interactive radius, location-source filters and a permission-aware audience breakdown. Carry the exact sample selection into a simulated broadcast review without an account or real email sends. The Lens schematic runs locally without a map API.",
        },
      ],
    },
    {
      date: "December 15, 2026",
      items: [
        {
          title: "Location intelligence in contact profiles",
          body: "Review recent capture form submissions separately from the saved contact location. IP estimates and visitor-shared device coordinates are labeled by source, with unknown historical data clearly identified. Owners can see the recorded network IP.",
        },
        {
          title: "Automatic IP enrichment for new Capture Forms",
          body: "New forms enable IP-derived geographic information by default. The public form explains what is collected on submission, device location sharing stays optional, and existing form settings are unchanged. Operators can disable enrichment.",
        },
        {
          title: "Verify tested broadcasts on the server",
          body: "Broadcast review now requires a server-verified test receipt for the saved draft revision. Changed or expired reviews are rejected before sending or scheduling, and scheduled broadcasts must be unscheduled before editing.",
        },
        {
          title: "Analytics puts audience health first",
          body: "See current confirmed email eligibility and coordinate coverage separately from reporting-window activity. Recorded open and click rates require measured email sends, new contact records are not described as net growth, and form download clicks are not presented as unique claims. Changing periods no longer lets a late response replace the selected report.",
        },
        {
          title: "Review capture forms before publishing",
          body: "The builder now separates setup, permission and fields, design, and final review. Review the target list, location settings, layout and preview before publishing. Public forms isolate their state by form ID and guard duplicate submissions. Radius-panel animations respect reduced motion and are cancelled on navigation.",
        },
        {
          title: "A clearer first-broadcast guide",
          body: "Updated the documentation, provider setup and FAQ to explain permission, location coverage, test sends and reporting limitations. Mobile documentation now has direct page navigation. Overview provides a four-step setup checklist and isolates state by account and workspace.",
        },
        {
          title: "Explore a guided interactive demo",
          body: "Filter a fictional audience, apply geographic selections, customize a real form preview and simulate a broadcast review without sending an email. Sample analytics use clearly labeled fictional results.",
        },
        {
          title: "A clearer introduction to Veloce",
          body: "The homepage explains how capture forms, geographic lists, broadcast review and analytics fit together. The sample audience can be filtered, illustrative data is clearly marked, and eligibility is described separately from delivery. The original Stop Renting Your Audience headline remains.",
        },
      ],
    },
    {
      date: "December 14, 2026",
      items: [
        {
          title: "A safer final review for Broadcasts",
          body: "Review your tested address, audience, and send timing before submitting a broadcast. The recipient count and targeting are checked again; changes require another review. Tests also expire when CSS or plain-text content changes. Broadcast drafts are isolated by workspace and the editor is locked while preparing review.",
        },
        {
          title: "Measure the performance of each Capture Form",
          body: "Capture Forms now shows recorded loads, recorded submissions and submissions per load over 7, 30 or 90 days. Missing data is not shown as zero, and editing stays available when analytics cannot load.",
        },
        {
          title: "Capture Forms preview the real published layout",
          body: "The editor and public form share the same renderer, including slim and compact layouts, custom colors, fields and success messages. Preview desktop and mobile widths without creating contacts. New forms start with location collection off; existing enabled forms explain approximate IP location and ask for precise coordinates only when a visitor chooses to share them.",
        },
        {
          title: "Understand who you can reach by location",
          body: "The map reports coordinate coverage and confirmed email eligibility within selected areas, separately from all geographic matches. Overlapping circles count a contact once. Missing or unavailable data is explicitly identified.",
        },
        {
          title: "Location filters that stay with your workspace",
          body: "Applied radius selections now restore in both Contacts and the map within your browser tab, independently for each account and workspace. Saved filters also preserve date ranges and restore the map selection. Geographic matches are explained separately from email eligibility.",
        },
        {
          title: "A clearer overview and more accessible controls",
          body: "The Overview distinguishes total contacts from confirmed contacts eligible for email, when the reachability service is available. Shared form controls have clearer keyboard focus, accessible help and error messages, and keyboard-accessible password visibility. Empty and loading states share the calmer dashboard styling.",
        },
        {
          title: "More honest radius targeting counts",
          body: "The contact map labels estimates when a live count is unavailable, explains whether the estimate comes from map clusters or loaded contacts, and refreshes the count when the selected area changes.",
        },
        {
          title: "A lighter start and more resilient navigation",
          body: "Dashboard search, keyboard shortcuts and help now load with the dashboard rather than the public pages. If an application update leaves your browser requesting an old file, automatic recovery is limited so a persistent connection problem does not trap you in a reload loop.",
        },
        {
          title: "A cleaner workspace",
          body: "The dashboard has a more consistent layout, with clearer navigation, quieter borders and more room for the things you actually work on. Overview, Contacts, Broadcasts, Analytics, Deliverability, Settings, Capture Forms and Media have all been refined.",
          list: [
            "The desktop sidebar is back, and the mobile menu supports keyboard navigation and closes with Escape.",
            "Keyboard focus returns to the menu button when you close it. Destructive confirmations default to Cancel, and animations respect reduced-motion preferences.",
          ],
        },
        {
          title: "More control over your audience",
          body: "CSV imports now preserve existing contacts and their consent settings. Import and bulk-action results distinguish new records from ones that were skipped, and suppressed contacts are protected from ordinary deletion.",
          list: [
            "Quoted CSV fields can contain line breaks without being split into separate contacts.",
            "Contact status filters distinguish confirmed, pending and suppressed records more clearly.",
          ],
        },
        {
          title: "Safer broadcast preparation",
          body: "The broadcast editor does a better job of preserving drafts and keeping the send review in sync with the content. Sending safeguards have been strengthened so interrupted or uncertain deliveries are handled more carefully instead of blindly retried.",
          list: [
            "Changes to the content can require a fresh test before sending.",
            "The delivery process rechecks recipient eligibility and consent.",
          ],
        },
        {
          title: "Reporting that tells you what it knows",
          body: "Analytics and Deliverability now distinguish recorded engagement from unavailable or incomplete information. Capture-form submission totals use database counts rather than counting a limited set of returned rows.",
          list: [
            "Reports no longer quietly present truncated data as complete.",
            "A workspace with no sending history is not given a misleading deliverability score.",
          ],
        },
        {
          title: "Settings that preserve your configuration",
          body: "Saving your branding and provider settings updates the fields you changed rather than rewriting the whole configuration. Saved credentials are left alone unless you explicitly change them, and unsuccessful loads are distinguished from empty settings.",
          list: [
            "Sending settings can be changed by workspace owners.",
            "The Security tab checks whether two-factor authentication is already enabled. Account security changes and recovery-code handling have additional safeguards.",
          ],
        },
        {
          title: "Capture forms that keep your work",
          body: "Going back a step in the form builder now preserves your draft. The builder checks that your selected list is available, clears incompatible giveaway content when you change form types, and prevents overlapping save requests.",
        },
        {
          title: "Find and manage files more easily",
          body: "The Media library now supports filename search, clearer file-type filters and confirmation before deletion. Storage figures refresh after changes, and the library explains that shared file links are public.",
        },
      ],
    },
    {
      date: 'December 13, 2026',
      items: [
        {
          title: 'Clearer errors in Settings',
          body: 'Settings now tells you when team members or audit logs could not be loaded instead of silently leaving the previous view on screen.',
        },
      ],
    },
    {
      date: 'September 20, 2026',
      items: [
        {
          title: 'See how much bandwidth your giveaways are using',
          body: 'Media now shows two meters instead of one. Storage is how much room your files take up. Downloads is what those files cost to hand out, which is the number that matters if a giveaway takes off, and each file shows how many times it has been claimed this month.',
        },
      ],
    },
    {
      date: 'September 20, 2026',
      items: [
        {
          title: 'Media: see everything you have uploaded in one place',
          body: 'Uploaded files were only visible inside the capture form builder, which meant you could see them at the moment you were about to use one and nowhere else. There is now a Media page under Growth.',
          list: [
            'Images show a thumbnail; everything else shows its type, so the grid is scannable rather than a wall of identical icons.',
            'Each file says which capture forms are giving it away, and files in use cannot be deleted by accident.',
            'Filter by images, audio, documents or archives, copy a direct link, and see how much of your space is left.',
            'MP3, text and CSV were always accepted, but the upload hint did not list them and made them look unsupported. It does now.',
          ],
        },
      ],
    },
    {
      date: 'September 19, 2026',
      items: [
        {
          title: 'Export a list from the list itself',
          body: 'Opening a list showed you who was in it and gave you no way to take them with you, so the only route was to rebuild the same list as a Contacts filter and hope the two agreed. There is now an Export button on the list.',
          list: [
            'The file is named after the list, so a folder of exports is readable.',
            'Same columns and the same spreadsheet safety as the Contacts export.',
          ],
        },
      ],
    },
    {
      date: 'September 19, 2026',
      items: [
        {
          title: 'The location filter no longer hides behind a dropdown',
          body: 'The map is one of the most useful things in Contacts and it was tucked inside a collapsed bar that looked like an advanced setting, so most people never found it. It now says what it does and opens on its own whenever a location filter is already applied.',
          list: [
            'Coming back to Contacts with a radius applied shows the map, instead of a filtered list with no visible reason.',
            'The demo page shows the map straight away rather than making you go looking for it.',
          ],
        },
      ],
    },
    {
      date: 'September 19, 2026',
      items: [
        {
          title: 'Upload the file you are giving away, instead of hosting it yourself',
          body: 'A lead magnet used to need a link to a file you hosted somewhere else, which meant a Drive share or your own site, and a broken link only showed up for the person who had already handed over their email address. You can now upload the file to your library and pick it when building the widget.',
          list: [
            'Files are reusable: upload once, give it away from as many widgets as you like.',
            'Pasting a link still works, and is still the better option if you have a large list.',
            'Deleting a file that a live widget is still handing out is refused, so you cannot break a giveaway by tidying up.',
            'Up to 10 MB per file, 100 MB per account.',
          ],
        },
      ],
    },
    {
      date: 'September 18, 2026',
      items: [
        {
          title: 'The watermark across the radius map is gone',
          body: 'Our map provider started requiring an account key and stamped "API key required" diagonally across every tile until they got one. The map itself never stopped working, but it looked broken. It is now keyed, so the tiles are clean again.',
        },
      ],
    },
    {
      date: 'September 12, 2026',
      items: [
        {
          title: 'The radius filter counts your whole audience, not just the page on screen',
          body: 'The map and the "subscribers in range" figure were both worked out from the fifty contacts the table had loaded, so on a large list they described a sample. Drop a pin on a city with five hundred contacts in it and it could report two. Both now come from your full list.',
          list: [
            'The count is exact, and no longer marked with a "~" unless it genuinely is an estimate.',
            'The map plots everywhere your contacts are, with each circle sized by how many are there, so a city of five hundred no longer looks like a city of four. Hover one for the exact figure and its health split.',
            'A radius covering more than a thousand contacts used to quietly stop counting at a thousand. It no longer does.',
          ],
        },
      ],
    },
    {
      date: 'September 11, 2026',
      items: [
        {
          title: 'The docs no longer say SMS works, because it does not yet',
          body:
            'The FAQ answered "Can I send SMS messages too?" with "Yes", and the feature list ' +
            'presented SMS and RCS as things you could use today. Neither was true: SMS sending ' +
            'is switched off, and RCS was never built. Those pages now say what is actually ' +
            'available, and the privacy policy and terms have been corrected the same way.',
          list: [
            'Signup forms do already collect phone numbers and SMS consent, so the audience is being built',
            'Sending stays off until 10DLC registration clears with the carriers, which is a separate approval process',
            'RCS is on the roadmap and nowhere else',
          ],
        },
      ],
    },
    {
      date: 'September 10, 2026',
      items: [
        {
          title: 'Phone numbers are kept in one place, in one format',
          body:
            'Contacts were storing phone numbers in two different places depending on how they joined: ' +
            'numbers from a signup form went one way, numbers from an import or added by hand went another. ' +
            'The Contacts table papered over it by reading both. Everything now lives in one field, saved in ' +
            'international format, so a number means the same thing wherever it came from.',
          list: [
            'Adding a contact with a number that cannot be read now tells you, instead of saving the contact without it',
            'Importing a CSV now lists any numbers it could not read, separately from rows it skipped entirely',
            'Numbers are stored as +15125550199 whether you type them that way or not',
          ],
        },
      ],
    },
    {
      date: 'August 21, 2026',
      items: [
        {
          title: 'Send to an area, properly',
          body: 'Filter your contacts by radius, then turn the result into a list and send to it. Choosing "Geo-Targeted" on a broadcast used to show a map that quietly did nothing - the radius was never applied and the broadcast went to your whole audience. That option has been removed rather than half-fixed.',
          list: [
            'Contacts, then draw a radius, then "Create list from these" - the list appears in the audience picker on a broadcast',
            'A list can be checked before you send, which a map cannot',
          ],
        },
        {
          title: 'The radius filter actually filters',
          body: 'Applying a radius showed the right count and then listed everybody. Two requests were racing and the unfiltered one usually won. It now shows the contacts inside the radius, and the export and list buttons act on exactly that set.',
          list: [
            'Selecting more than one area now searches all of them. Only the first was used, so adding a second area could empty your list entirely',
            'Picking 25 miles gave you 10 - the radius was being dropped on the way to the server',
            'Export CSV takes your current filter instead of always exporting everyone',
            'Contacts outside the radius are dimmed on the map, so it is clear what is selected',
          ],
        },
        {
          title: 'Smaller fixes',
          body: 'A pass over things that were wrong rather than merely rough.',
          list: [
            'The joined-after and joined-before filters were two unlabelled empty boxes',
            'The calendar view was showing the table underneath it',
            'Pages no longer get cut off on a phone',
            'Feedback, Newsletter, Event RSVP and SMS capture forms can be created - four of the six types could not be saved',
            'A coupon form now has somewhere to put the coupon code',
          ],
        },
      ],
    },
    {
      date: 'August 17, 2026',
      items: [
        {
          title: 'Choose when a broadcast sends',
          body: 'The last step of sending now asks when. Send now goes out immediately; schedule picks a date and time, shown in your own timezone. Previously there was no way to say when you wanted something to send.',
          list: [
            'A scheduled broadcast can be put back to draft any time before it goes',
            'Scheduled sends are now picked up within five minutes of the time you set, rather than once a day',
          ],
        },
        {
          title: 'Send now actually sends',
          body: 'Pressing Send did not send. It marked the broadcast as pending and handed it to a job that ran once a day at midnight UTC, so anything sent after that hour waited until the following night with nothing on screen to say so. Send now sends, and tells you how many it reached.',
        },
        {
          title: 'Your dashboard numbers are back',
          body: 'Audience, Broadcasts Sent, Avg Open Rate and Avg Click Rate all showed a dash on the overview page regardless of what was in the account. The figures were being read from the wrong place and never reached the cards. Recent activity was blank for the same reason.',
        },
        {
          title: 'A large send can no longer be sent twice',
          body: 'A broadcast too big to finish in one pass is completed in the background. Two internal corrections here: that follow-up could not record its own progress, and a send running longer than the interval between checks could be picked up a second time while the first was still going, which would have delivered it twice to the same people. Neither had been reached yet, as no send has been large enough.',
        },
      ],
    },
    {
      date: 'August 16, 2026',
      items: [
        {
          title: 'Broadcasts to a list work',
          body: 'Choosing a list as the audience failed with "Failed to create campaign", and picking Geo-Targeted made the draft stop saving. Both were the database rejecting a value the picker offered. Both audiences now work, and a rejected value says which one it was instead of reporting a generic failure.',
        },
        {
          title: 'Test sends arrive',
          body: 'Send yourself a test reported success and delivered nothing - it was wired to a provider that had never been configured. It now sends through your workspace provider with your branding, so the test looks like the real thing, and it tells you when the provider rejects it rather than claiming it was sent.',
        },
        {
          title: 'Preview without leaving the editor',
          body: 'Send Me A Preview is now in the editor itself. The split view also updates as you type - it painted once and then went stale, which is why it seemed to need clicking around to refresh.',
          list: [
            'The subject line suggester has been removed. It assembled confident-sounding lines out of the most common word in your draft, which is the wrong kind of help for the one line that decides whether the rest gets read',
          ],
        },
        {
          title: 'Analytics counts everyone',
          body: 'Subscriber growth read at most a thousand contacts and counted those, so on a large list the chart was flat and new signups were invisible. It is now counted by the database with no ceiling.',
          list: [
            'Capture form submissions and downloads now appear in analytics - they had no campaign attached, so they were excluded from every figure on the page',
            'The live activity feed works, and shows only your own workspace',
          ],
        },
        {
          title: 'Unsubscribing takes effect immediately',
          body: 'A large broadcast is delivered in batches over time. Someone who unsubscribed while one was in flight was still sent it, because the recipient list was fixed when the send started. Opting out now applies to a broadcast already on its way, not just the next one.',
        },
        {
          title: 'Contacts',
          body: 'The phone column is now shown, Export CSV has moved somewhere findable, and each export button says which set of contacts it means.',
          list: [
            'Ticking rows and exporting now exports those rows, rather than everything matching the current filter',
          ],
        },
        {
          title: 'Capture forms',
          body: 'Adding someone to a list is now an explicit choice on the form rather than something that happened automatically. A form that hands over a file and a form that signs someone up for future mail are different promises.',
          list: [
            'The delivery email can be edited per form - subject, message, and where the download button goes',
            'A headline field was added to that email',
            'The download stays behind the email when the email was sent, and is still offered on screen when it was not',
            'Embedded forms size themselves correctly - no clipped email field, no giant placeholder while loading, and they fill the width the page gives them',
          ],
        },
        {
          title: 'Signing in with Google and GitHub',
          body: 'Both were broken by an internal rename and now work again.',
        },
        {
          title: 'Marketing consent is enforced',
          body: 'Consent is recorded when contacts are imported, and automated emails now respect the same rules broadcasts do. Automations could previously mail people that a broadcast would have skipped.',
        },
      ],
    },
    {
      date: 'August 10, 2026',
      items: [
        {
          title: 'Capture forms now send the download they promise',
          body: 'A lead magnet form told people to check their inbox for their download link, and no email was ever sent. The link is now emailed as soon as the form is submitted, and it also appears on screen straight away so it arrives whether or not the email does.',
          list: [
            'If the email cannot be sent, the form says so instead of claiming it is on its way',
            'Opening the link is recorded, so you can see who claimed a download',
          ],
        },
        {
          title: 'Confirmation emails were never being sent',
          body: 'Signups through a capture form or an embedded form should receive a confirmation email. None of them ever did, because the sending was wired to a provider that had never been configured. It now uses the same provider setup as everything else.',
        },
        {
          title: 'Unsubscribes are remembered',
          body: 'Unsubscribing deleted the contact outright. That meant re-importing a list could quietly put someone back on it and start emailing them again. An unsubscribe is now kept as a permanent record: the contact stops receiving everything immediately, and stays that way even if the same address is imported later.',
          list: [
            'Their history is no longer erased, so past broadcast results stay accurate',
            'Use the delete option on a contact if you need their data removed entirely',
          ],
        },
        {
          title: 'Signing up could get stuck',
          body: 'The security check on the signup and sign-in forms could hang without ever finishing, leaving Create Account greyed out with no way forward. It now gives up after a short wait and lets you continue.',
        },
        {
          title: 'Passwords need at least 12 characters',
          body: 'The minimum was six. New passwords need twelve, and a passphrase is a good way to get there. Existing passwords keep working, and signing in is unaffected.',
        },
        {
          title: 'Smaller corrections',
          body: 'A pass over the marketing site and documentation for things that were inaccurate rather than merely rough.',
          list: [
            'Setup instructions asked for full-access provider keys; they now ask for send-only permissions, which is all Veloce uses',
            'Documentation links for features that had no page were removed rather than quietly showing the introduction',
            'The homepage "get notified" form was posting to a workspace that does not exist, so it never captured anyone',
            'Removed audience and campaign figures that were not real',
            'Pages now open at the top when you navigate to them',
          ],
        },
      ],
    },
    {
      date: 'August 4, 2026',
      items: [
        {
          title: 'Radius search actually works',
          body: 'Filtering contacts by distance from a point returned an error every time it was tried. It works now. Radius is measured consistently between filtering and sending, so the people you see are the people who get the broadcast.',
          list: [
            'Imported contacts need latitude and longitude columns to appear in a radius search - the CSV template now includes them',
            'Contacts who sign up through a capture form get their location automatically',
          ],
        },
        {
          title: 'Your brand colours and logo are used',
          body: 'Setting a logo and brand colours in Settings previously changed nothing anywhere. They now appear in the broadcasts you send and on the public web version of a broadcast.',
        },
        {
          title: 'Capture forms fit the page they are on',
          body: 'Embedded forms resize themselves to their content instead of using a fixed height guessed when you copied the code. That fixes forms being cut off on narrow screens and leaving empty space on wide ones. Re-copy your embed code to pick this up.',
        },
        {
          title: 'Lists and saved filters are no longer both called segments',
          body: 'A list is a group you put contacts into and they stay there. A saved filter re-runs itself every time you apply it. Both were called segments, which made it unclear which one you were looking at. Saved filters now show when one is applied and can be cleared or removed.',
        },
        {
          title: 'The template picker has been removed',
          body: 'New broadcasts open on an empty editor. The picker interrupted writing more than it helped, and saved templates went with it. (Announced July 25.)',
        },
      ],
    },
    {
      date: 'August 3, 2026',
      items: [
        {
          title: 'Sending now has steps',
          body: 'Writing and sending used to be one button and one confirmation. It is now write, preview, send yourself a test, confirm who is receiving it, then send.',
          list: [
            'A test send is required before the final send, and editing the content afterwards asks for a fresh one',
            'The recipient count is real - it is produced by the same rule that picks who actually receives the broadcast',
            'The old confirmation showed an invented recipient count, an invented cost, and named the wrong email provider',
          ],
        },
        {
          title: 'Security activity on your dashboard',
          body: 'Sign-ins, contact exports and imports, deletions, credential changes and team changes are now recorded and shown to account owners.',
        },
        {
          title: 'Exports return everyone',
          body: 'Exporting contacts silently stopped at 1,000 rows. Exports are also now limited to editors and owners, and are safe to open directly in a spreadsheet.',
        },
        {
          title: 'The contacts map stays behind the menu',
          body: 'The map on the Contacts page covered the navigation bar when scrolling up.',
        },
      ],
    },
    {
      date: 'August 2, 2026',
      items: [
        {
          title: 'Bring your own Resend or SendGrid account',
          body: 'Your provider API key is saved against your workspace, so your broadcasts send from your own account and your own sending reputation. Previously the key field looked like it saved and did not.',
        },
        {
          title: 'Deliverability tells you what is missing',
          body: 'The deliverability page reported a generic failure when it simply had no sender email to check. It now says so, and links to where to set one.',
        },
      ],
    },
    {
      date: 'July 25, 2026',
      items: [
        {
          title: 'Deeper analytics, faster answers',
          body: 'Click an hour on the activity heatmap to filter the day-by-day breakdown down to just that hour. Drag across the growth chart to compare any range against the period overall, and an always-visible average line makes trends easier to spot at a glance.',
        },
        {
          title: 'Start from a template',
          body: 'New broadcasts now offer a starting point instead of a blank editor - pick the built-in two-voice template or any of your own saved templates.',
        },
      ],
    },
    {
      date: 'July 23, 2026',
      items: [
        {
          title: 'More ways to send',
          body: 'Amazon SES now works alongside Resend and SendGrid, sending raw MIME so one-click unsubscribe headers are preserved, with automatic fallback to your backup provider on transient errors. Every option is named clearly wherever you look - the homepage, previews, and docs - so choosing is about your audience, not guesswork.',
        },
        {
          title: 'Better brand consistency',
          body: 'Fixed a theme mismatch that was silently rendering headings and the Veloce wordmark in the wrong font. Everything now displays in Bebas Neue across the site.',
        },
        {
          title: 'Improved accessibility',
          body: 'Focus rings and the demo button are now visible on dark sections, and the "Skip to content" link lands on the main content instead of nowhere.',
        },
        {
          title: 'A clearer demo experience',
          body: '"Watch Demo" is now "See Live Demo" - it opens an interactive product tour, not a video.',
        },
        {
          title: 'New newsletter example',
          body: 'Added a conversational, two-voice sample template with alternating speakers and a geo-personalized greeting, ready to preview and adapt for event announcements.',
        },
      ],
    },
    {
      date: 'July 22, 2026',
      items: [
        {
          title: 'More reliable campaigns',
          body: 'Campaign sending now runs through a durable per-recipient queue. If something interrupts a send, Veloce picks up where it left off instead of starting over.',
        },
        {
          title: 'Better error messages',
          body: 'Signup issues now tell you exactly what happened and what to do next, instead of a generic error banner.',
        },
        {
          title: 'Stability improvements',
          body: 'Fixed modal focus handling, a color-palette crash, and a contrast issue affecting secondary text.',
        },
      ],
    },
    {
      date: 'July 21, 2026',
      items: [
        {
          title: 'Introducing Deliverability Center',
          body: 'A new dashboard for understanding and improving email health. Check your domain setup, monitor authentication, and get recommendations for improving deliverability.',
          list: [
            'SPF, DKIM, DMARC, and MX checks',
            'Deliverability health scoring',
            'Domain verification tools',
            'Actionable, prioritized recommendations',
          ],
        },
        {
          title: 'Stronger foundations',
          body: 'Expanded TypeScript coverage across the app and improved API reliability.',
        },
      ],
    },
    {
      date: 'July 20, 2026',
      items: [
        {
          title: 'A stronger sending foundation',
          body: 'Rebuilt the email infrastructure to make providers interchangeable, with automatic fallback when one fails, smarter retry handling, and clearer send activity tracking.',
        },
        {
          title: 'Better testing tools',
          body: 'Added Sandbox Mode so you can test campaigns without sending real emails - preview engagement, analytics, and campaign behavior before going live.',
        },
        {
          title: 'Faster platform performance',
          body: 'Improved database performance, API consistency, and demo setup.',
        },
      ],
    },
    {
      date: 'July 19, 2026',
      items: [
        {
          title: 'Veloce becomes Audience OS',
          body: 'The product is shifting from a newsletter tool into a complete audience ownership platform. Updated language and navigation across the app:',
          list: [
            'Newsletters → Broadcasts',
            'Subscribers → Contacts',
            'Lists → Segments',
            'Widgets → Capture Forms',
          ],
        },
        {
          title: 'Better visibility',
          body: 'Added error monitoring, improved analytics, login tracking, and cleaner audience insights.',
        },
        {
          title: 'Cleaner experience',
          body: 'Removed unused systems, simplified navigation, and improved overall stability.',
        },
      ],
    },
    {
      date: 'July 18, 2026',
      items: [
        {
          title: 'Stronger security',
          body: 'Completed a security pass across the platform, including better protection for user data, safer authentication flows, improved API security, and updated dependencies.',
        },
        {
          title: 'Smarter capture forms',
          body: 'Forms now adapt based on what you are collecting - coupons reveal coupon codes, feedback forms collect responses, and lead magnets deliver downloads.',
        },
        {
          title: 'Better location tools',
          body: 'Improved geo-targeting with draggable map markers, saved location settings, and better location accuracy.',
        },
      ],
    },
    {
      date: 'July 17, 2026',
      items: [
        {
          title: 'Better onboarding',
          body: 'Added transactional emails for account creation and password resets.',
        },
        {
          title: 'Improved messaging tools',
          body: 'Added RCS previews, SMS improvements, location-based campaigns, and provider setup guidance.',
        },
        {
          title: 'Better imports',
          body: 'CSV imports now include clearer templates and guidance.',
        },
      ],
    },
    {
      date: 'July 16, 2026',
      items: [
        {
          title: 'More control over capture forms',
          body: 'Added full styling customization for widgets - colors, appearance, size, and embed behavior.',
        },
        {
          title: 'Audience targeting improvements',
          body: 'Added multi-location targeting, saved segments, and subscriber counts by area.',
        },
        {
          title: 'SMS and RCS foundations',
          body: 'Built the infrastructure for richer messaging beyond email.',
        },
      ],
    },
    {
      date: 'July 15, 2026',
      items: [
        {
          title: 'Better campaign infrastructure',
          body: 'Reworked campaign sending for reliability and scale, with improved queue handling, progress tracking, and better failure recovery.',
        },
        {
          title: 'Own your archive',
          body: 'Sent newsletters can now live as public pages, giving your content a longer life beyond the inbox.',
        },
        {
          title: 'Stronger positioning',
          body: 'Updated the product experience around audience ownership instead of just newsletters.',
        },
      ],
    },
    {
      date: 'July 14, 2026',
      items: [
        {
          title: 'Building the foundation',
          body: 'Added reusable UI components, improved SEO, and strengthened campaign workflows.',
          list: [
            'Component library',
            'Template saving',
            'Provider testing',
            'Structured metadata',
            'Improved search',
          ],
        },
      ],
    },
    {
      date: 'July 13, 2026',
      items: [
        {
          title: 'Email + SMS together',
          body: 'Veloce now supports multi-channel communication.',
          list: [
            'Email campaigns',
            'SMS campaigns',
            'RCS previews',
            'Location-based messaging',
            'Campaign analytics',
          ],
        },
      ],
    },
    {
      date: 'July 12, 2026',
      items: [
        {
          title: 'Better audience targeting',
          body: 'Added geographic filters, a campaign calendar, subject line suggestions, and subscriber search. Also improved workspace security and launched Landing Page V3.',
        },
      ],
    },
  ]
