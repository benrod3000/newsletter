# Veloce / December 17, 2026 release audit

## Scope and verified baseline

Production: https://newsletter.brod3000.com

| Repository | Verified deployment commit | Evidence |
| --- | --- | --- |
| newsletter | f218a45aafde04c707ee457d21e612a88b4c1b16 | Vercel READY; public route and SPA shell checks |
| newsletter-core | b23dc09021567648b247853da5ee0c8f27c78644 | Vercel READY; auth verification endpoint responded to an unauthenticated request |

Release candidate CI: frontend 295 tests / 53 suites; backend 637 tests / 84 suites; full schema and delivery database checks passed. These are automated release-candidate results, not an end-to-end production certification. Actual authenticated browser, mobile/desktop and provider-delivery tests remain unverified. No real customer data is expected according to the product owner. Do not assume that makes public signup or sending safe to test without controls.

## Goal

Audit the existing product before expanding its feature set. Use actual product journeys and reproducible evidence. No new paid services, live sends, destructive tests, external personal-data enrichment, or production database reset. Use fictional records and a designated test workspace. For sends, use a controlled test inbox and explicit permission; otherwise use mocks or a local fixture. Never expose secrets or raw customer records in findings.

## Scoring

| Dimension | Weight |
| --- | ---: |
| Security, privacy and data integrity | 20 |
| Functionality and reliability | 20 |
| UX and accessibility | 20 |
| Product differentiation | 15 |
| Architecture and maintainability | 10 |
| Brand and visual identity | 10 |
| Performance and operating costs | 5 |

Use a 0–10 grade for each dimension only after sufficient verification. Record coverage and mark untested checks as unverified, not passed. Do not report a definitive weighted score if material dimensions are unverified. P0 security, data loss or unintended-send defects and unresolved P1 core workflow failures block commercial readiness independent of score. P2 usability, accessibility or performance; P3 polish/maintenance; P4 optional enhancement.

## Customer journey acceptance tests

1. First visit and demo: understand ownership proposition; navigate all demo sections on phone; fictional data labeled; no sends or persistence.
2. Account and workspace: signup/login/logout/session expiry; verify owner/editor/viewer and cross-workspace isolation with test accounts. Test unauthenticated and forbidden routes.
3. Capture: create and preview form, confirm consent and duplicate handling, embed and submit synthetic contact, record source and optional location only as authorized; validate opt-out.
4. Contacts: inspect tags, notes and timeline; manual/bulk tagging; apply map radius and source filters; compare exact count, list membership and exported selection; test failure, pagination, simultaneous changes, zero results, role restrictions.
5. Broadcasts: draft/test/review/schedule/cancel, revision receipt, consent revalidation, provider retry and idempotency, ambiguous outcomes; no uncontrolled delivery.
6. Reporting: test Atlas, Passport, Receipt, report and media-kit scope, overlapping markets, missing measurements, redaction and refreshed evidence. No false precision or fabricated audience metrics.
7. Ownership: authorized exports, unsubscribe suppression, erasure/retention and safe reimport. Verify roles and audit trail. Distinguish observed evidence from estimates and inference.
8. Mobile/accessibility: touch, keyboard, focus restoration, labels, contrast, overflow, loading and error states at narrow and wide widths.
9. Operations: request budgets, visible polling, cron scheduling and failure recovery, dependencies, permissions, logging, backups/restore procedure, deployment rollback and cost/hosting terms before commercial use.

## Initial findings (source inspection, not verified incidents)

| ID | Priority | Evidence and next verification |
| --- | --- | --- |
| TAG-01 | P1 | Backend `src/lib/automations/smart-tags.ts` inserts classifications but does not reconcile expired ones; manual and automatic writers share `subscriber_tags` and its unique contact/tag key. Do not delete legacy tags based on name. Establish source-specific ownership, unknown legacy provenance, expiry and manual preservation; test atomic/retry-safe reconciliation. |
| TAG-02 | P1 | A contact with no open is assigned slipping even without evidence of a sent message; open/click events may be automated; latest UTC weekend open is not a stable reading preference. Replace misleading automatic labels with measured, time-bounded evidence; no negative inference from missing activity. |
| TAG-03 | P1 candidate | Global smart-tag cron iterates all workspaces; inspect whether the Settings switch is honored by scheduler, manual run and history. Verify opt-out, no-op and partial-run semantics; report actual writes, not attempted rows. |
| TAG-04 | P2 | Notes/tags read logs errors but responds with empty arrays; frontend cannot distinguish missing data from read failure. History aggregates manual and automated tags without source distinction. Verify errors, ownership and label accuracy. |
| AUD-01 | P1 | Contacts list falls back to displayed page length if server total absent. Require exact valid server count for selection actions. |
| AUD-02 | P1 | Filter-to-list pagination accepts missing totals, duplicates or concurrent drift and checks cap after termination. Test bounded, stable enumeration and refuse partial results. |
| SEC-01 | P2 | Viewer CSV export is blocked by backend minRole editor (source confirmed); Contacts still renders export actions without the matching role gate. Verify with an authenticated viewer and hide unavailable actions. No evidence of unauthorized CSV disclosure to viewers. |
| SEC-02 | P1 candidate | Raw IP retention, orphaned submissions and end-to-end erasure need verification. Review data minimization and role restrictions. |
| OPS-01 | P2 | Temporary exact preview-origin authorization is deployed. Once preview QA is retired, remove configuration in a deliberate backend release and verify CORS policy. |
| UX-01 | P1/P2 pending | Authenticated mobile/desktop rendering and core flows not verified. Grade only after actual browser evidence. |

## Pass 1: security and audience selection

Evidence against the production baseline above; no contact mutations or live sends performed.

- **Confirmed safeguard:** `withWorkspace` validates the session, resolves current active membership and minimum role, then mints a 60-second workspace-scoped database token. It fails closed on membership lookup errors. This is source evidence, not an end-to-end tenant isolation result.
- **Live negative checks:** unauthenticated GET requests to Contacts, CSV export and Smart Tags history, using a synthetic workspace UUID, each returned HTTP 401 with an authentication-required response. No records returned. Authenticated role and cross-tenant tests remain outstanding.
- **SEC-01 corrected:** CSV export handler explicitly requires editor. The earlier possible viewer data-access issue is not supported by the inspected source. Frontend role gating is incomplete.
- **AUD-03 / P1, confirmed source defect:** Contacts filters confirmed/pending to exclude suppressed records and supports unsubscribed, suppressed, active, at_risk and cold. Export branches only test confirmed/pending booleans, omit suppression rules and ignore the other supported statuses. The UI forwards those same statuses and confirms the displayed total. Consequently an export can contain records beyond the requested subset. This affects authorized exports, not demonstrated cross-tenant access. Fix: shared strict status semantics in normal, geographic and list paths; include health fields where necessary; reject unsupported statuses; test exact fixture ID sets for every status, including mixed suppressed/confirmed rows. Test explicit selected-ID scope independently. No live CSV containing contact data was downloaded.
- **AUD-04 / P1:** normal Contacts pagination orders by created_at alone; imported records may share timestamps. Non-unique order plus offset pagination and lack of exact-count/duplicate checks in filter-to-list enumeration can silently omit or repeat IDs. The backend also replaces missing exact count with zero. Require valid exact counts on both ends, stable tie-breaking and bounded enumeration; fail closed on observed drift. Stable ordering alone is not a snapshot guarantee.
- **DEL-01 / P0 if enabled, presently configuration-gated:** Auto-Clean is globally disabled unless AUTO_CLEAN_ENABLED equals true. Vercel environment metadata returned no variable with that name and zero hidden production variables. Do not enable it: existing source relies on workspace-level activity and default health scores, not per-contact proof of delivery; engagement lookup can be truncated by row limits, and audit/delete are not transactional. Automatic permanent deletion based on missing engagement contradicts accuracy-first principles. Keep disabled pending a separately reviewed, explicitly authorized, non-destructive alternative. No job triggered.
- **TAG-03 refined:** nightly Smart Tags runner enumerates every workspace without a settings check; manual runner returns HTTP 200 even if the result carries an error. Settings' history and run controls need end-to-end verification. Treat toggle and partial-success behavior as audit targets.

Do not assign a final numerical grade yet: authenticated journeys, privacy lifecycle, browser/device behavior, sending and performance are unverified.

## Pass 2: broadcast integrity and consent

Production backend baseline b23dc09021567648b247853da5ee0c8f27c78644. Source inspection plus a read-only production aggregate query on December 17, 2026. No delivery, cron trigger, unsubscribe or other mutation was executed.

- **Observed current state:** zero scheduled campaigns, sending campaigns, open sending jobs, pending recipients, pending recipients with dispatch markers, and active automation triggers at time of query. This reduces immediate exposure, not proof that historical delivery was correct.
- **Verified source safeguards:** immediate workspace broadcast send requires editor role, a signed two-hour review receipt bound to user/workspace/campaign/revision, and a conditional claim; provider-accepted test issues receipt after conditional revision update. Queue claims and pre-dispatch checks revalidate suppression and channel consent; dispatch markers fence uncertain results; Resend retries use a job/recipient idempotency key and keyed sends disable provider fallback. Recovery checks immutable snapshot, provider fingerprint and attempt identity. These are source and existing test evidence, not live provider certification.
- **SEND-01 / P0 launch blocker, confirmed source defect:** scheduled processor generates and stores attemptId on campaign but omits it when invoking sendCampaignBlast; enqueue therefore records null on the job. Recovery requires the matching attempt ID, so a partially completed scheduled send can be abandoned, and stale campaign reconciliation can incorrectly reset it to draft as if no job existed. A later manual retry can potentially duplicate already accepted deliveries. Fix propagation across scheduled path and refuse automatic draft reset when ambiguous job history exists. Add regression covering partial scheduled send, crash/recovery, old/null job identity and duplicate prevention. Do not reproduce with real mail.
- **SEND-02 / P0 launch blocker, confirmed source race:** scheduled processor's due SELECT reads content but conditional claim checks only status. Concurrent unschedule/edit/reschedule can reintroduce scheduled status with a new revision/future date, and stale processor could claim and send the prior content. Include selected revision, due time and workspace in conditional claim, obtain actual claimed snapshot, test concurrent cancel/reschedule/edit. No observed real incident.
- **SEND-03 / P1:** backend Vercel configuration runs scheduled campaign processing once daily at 00:00 UTC, recovery once daily at 01:00 UTC, despite code comments describing five-minute processing. Verify live schedule and UI promises. No claim of precise timing; expose actual delivery window/limitations or constrain unsupported scheduling until reliable processing is available. Do not add paid scheduler without approval.
- **SEND-04 / P0 candidate:** legacy automation worker selects eligible contacts at start and invokes direct sendEmail, rather than durable campaign dispatch with per-recipient immediate consent recheck. Inspect provider/sandbox behavior, configuration fallback, concurrent opt-out and outcome handling before enabling automated emails; zero active triggers presently observed. Require same permission, sender, sandbox and ambiguity guarantees as broadcasts or disable send-email automation.
- **SEND-05 / P1 candidate:** unsubscribe handler preserves suppression and original timestamp, but skips updating records with a pre-existing suppressed_at and treats token existence as success. Verify consistency of suppressed_at with suppressed/consent flags across re-consent and provider paths; ensure successful opt-out always corresponds to current ineligibility, no deletion or loss of suppression history.
- **SEND-06 / P1:** immediate/scheduled outcome updates do not inspect database error or affected-row count before reporting success; existing recovery may repair state but a user can see misleading results. Test result persistence failure, conservative reporting and safe reconciliation.
- **OPS-02 / P1 commercial gate:** documented backup/restore rehearsal and provider webhook authentication remain unverified. Do not infer readiness from unit tests or deployment state.

Keep scheduled and automated live sends out of acceptance testing until SEND-01/02 are repaired and tested. Run mocked provider and isolated database scenarios first. No commercial readiness score until critical gaps are resolved.

## Pass 3: corrective release candidate and automation processor

The following changes are prepared on branches, not claimed as live:

- [Backend #43](https://github.com/benrod3000/newsletter-core/pull/43): scheduled attempt identity and revision fencing, conservative reconciliation/outcome reporting, shared export status semantics and stable exact-count paging, and retirement of persistent automatic smart-tag classification. Recorded activity is scoped to the contact/workspace, gated by current analytics consent and computed on demand over 45 days. Legacy saved tags remain unclassified and intact. Retired smart-tag cron removed from schedule and Basic Auth exemption. No schema changes.
- [Frontend #58](https://github.com/benrod3000/newsletter/pull/58): bounded complete selection enumeration, export role controls, clear separation of saved tags from recorded activity and help copy that does not promise unattended automation or universal sandbox isolation.
- Verification: prior frontend CI/changelog passed. Backend first candidate passed 649/650 tests, typecheck, lint, full schema and delivery database checks; the failing cron consistency test correctly identified an obsolete exemption. Corrected configuration, kept the strict test; re-run fresh CI on both final heads. Same-count offset-membership drift remains possible, so selection is not an immutable snapshot. Scoped recorded-activity endpoint and authenticated browser/role acceptance tests still required.

### Confirmed additional source defects in legacy automations

`app/api/admin/automations/process/route.ts` on the backend corrective branch:

- **SEND-04A / P0 launch blocker:** both email paths use direct provider send, do not load sandbox mode, select eligibility only once and do not recheck current consent at dispatch; workspace provider credentials can fall back to platform environment keys. Existing log claims reduce duplicates but are not equivalent to reviewed, durable per-recipient dispatch. Disable legacy email execution until it uses the safe delivery pipeline or an equivalent independently tested contract. Never test with real sends.
- **SEND-04B / P1:** scheduled automation claims the whole trigger, reads at most 100 contacts, catches individual failures, unconditionally settles success and deactivates. Larger audiences or partial delivery are silently lost; database update outcomes are not verified. Joined-contact automation repeatedly reads up to 100 rows before claim, with no stable ordering/cursor or exclusion of previously claimed contacts; overlap and outages can starve recipients. Require honest per-recipient outcomes, bounded stable enumeration and explicit recovery semantics.
- **SEND-04C / P1 candidate:** the add-to-list branch does not check the membership upsert result before marking claims successful, and the worker does not directly verify target list ownership. Inspect CRUD validation and database constraints before assigning isolation severity. Test failed writes and target workspace mismatch.
- **SEND-04D / P1:** automation logs include recipient email in trigger event data and settlement errors are only logged. Review retention and scope; do not claim successful writes unless persisted.

No additional live data inspection, sends, schedule invocation or configuration changes during this pass. Next: validate corrective CI and review release approval, then separately gate legacy email worker and test with mocked providers. Reassess the automation creation UI and daily scheduling promises before commercial readiness.

## Pass 4: approved production release verification

On December 17, 2026, the product owner explicitly approved release of backend #43 and frontend #58 after CI passed.

| Component | Production merge commit | Evidence |
| --- | --- | --- |
| Backend #43 | 6f37376336b176e6b663795d1f9153b8c4320730 | Vercel READY, production alias newsletter-core.vercel.app, deployment dpl_2Aw2UhKYr2YDf4TLPoxrw15soTc2 |
| Frontend #58 | e815f45096767a073088685380b5e8ca3d6e45a3 | Vercel READY, production alias newsletter.brod3000.com, deployment dpl_DNeARdZ1ipEyAoXcS2JBQmx2DYmF |

- Exact tested PR heads: backend 0a09aae95536385918b334d2822134296d9a776e (650 tests / 86 suites), frontend 88d2e14ad33b8bbc73e7ad15949fdd06547a5cdc (304 tests / 54 suites). All CI/build/changelog, backend delivery DB and full disposable-schema checks passed. Deployed sequentially with backend confirmed READY first.
- Compared deployed merge SHAs to prior production baselines listed in Scope; release files and both changelogs present. Live public changelog rendered December 17 entries "Contact activity without guesswork" and "More reliable contact selections" in a browser. Source and production deployment verified; authenticated contact and scheduled-send journeys remain unverified. No live test emails or database mutations. Runtime error/fatal log count queries for both new deployments (15-minute scope) returned no groups; traffic is low/unverified so this is not a health certification. Zero drains configured; Hobby retention limited.
- Record older public changelog's August 17 five-minute scheduling promise as stale against today's daily cron configuration; do not rewrite historic notes. Add an accurate current scheduling limitation when SEND-03 is corrected. Schedule execution timing is not part of this release.
- Release approval is not commercial launch certification. SEND-04A legacy automated delivery remains a P0 launch blocker; gate it next. Do not enable or test with real mail. No migration or paid service added.

## Pass 5: automation containment and scheduling verification

### Additional confirmed source findings (production baseline backend 6f37376336b176e6b663795d1f9153b8c4320730)

- **SEND-04E / P0:** the external custom automation webhook queries active triggers using a system client, accepts requests when its optional secret is absent, inserts arbitrary event payloads and marks rows successful without executing any action. Disable the endpoint without accepting or parsing event payloads while there is no reviewed execution contract. No production webhook invocation was made.
- **SEND-04F / P0:** confirmation-reminder selects pending contacts before send without an immediate state recheck/claim; after an uncertain mark failure it can resend. Its seven-day hard-delete routine selects IDs then deletes without rechecking confirmation or suppression in the DELETE predicate, potentially deleting an opted-out or newly confirmed record during a concurrent change. Temporarily retire this worker; do not initiate any deletions or live mail.
- **SEND-04G / P1:** capture-form submit records a pending custom automation log with duplicate email/context even though the worker selects triggers directly, and the webhook does not implement actions. Stop enqueuing these logs; keep capture submissions, membership consent rules and requested-file delivery intact.

**Containment candidate:** backend [#45](https://github.com/benrod3000/newsletter-core/pull/45) removes the legacy custom-worker, confirm-remind/expiry and auto-clean scheduled paths/auth exemptions, returns status 410 at retired endpoints, denies new trigger creation after workspace auth, leaves stored definitions and histories untouched, and removes capture enqueue. Frontend [#59](https://github.com/benrod3000/newsletter/pull/59) exposes read-only paused status, loading/error states and accurate unavailable/coming-soon labels. Initial signup confirmation, reviewed broadcasts, and requested capture-file delivery are unaffected by these changes. Mocked route tests cover no provider/database access from retired routes, workspace auth, saved data, and preserved capture delivery. No migration or live test. Passing CI and explicit owner approval required before deployment. This is containment, not a rebuilt automation product.

### SEND-03 corrected by production evidence (read-only)

Earlier passes inspected Vercel's daily cron alone; the project also has migration 070's Supabase pg_cron + pg_net processor. Querying only job metadata and aggregate execution counts on December 17 showed `process-due-campaigns` active at `*/5 * * * *`, **24/24 successful database job runs in the previous two hours**, latest 23:25 UTC. Recent pg_net response metadata showed 24 HTTP 200 responses with no timed-out rows; two after the backend #43 release matched the processor response shape (processed/sent/failures fields). No raw HTTP content, Vault values, contact data, or manual cron calls accessed. Job success itself is not proof of provider delivery; the response match supplies stronger evidence of route reachability but is not a per-request attribution guarantee. This refutes the conclusion that processing only runs once daily. Keep existing scheduler and zero-budget strategy; test timing with a safe fixture and avoid promising exact delivery time. Clarify stale certainty in the send review UI, rather than rewriting historical changelog entries or adding a paid scheduler.



### Approved containment release verified (December 17, Pacific time)

Owner explicitly approved backend #45 and frontend #59 after all CI, changelog, schema and delivery DB checks passed. Backend merge `150101c88b12c92d92d7bdbe64ebfe9651474fa2` (READY production `dpl_ABfzmGJ694wKzXn3WEPkVFA4h4Tv`, newsletter-core.vercel.app); frontend merge `b8c259df7031f293d55490c7688dbf4a5464b467` (READY production `dpl_FSx667Lcvd4E5ew1ixTS1sMJ5PPL`, newsletter.brod3000.com). Backend was READY first, then frontend merged. Exact tested heads `cb7f55e9dbf4e5b0bc9f1ed46f9d435299fea67a` (653 tests/87 suites), `5ca52ad014b7a80b1b302189df4a993f2f4deb26` (306 tests/54 suites). Both deployment-specific 15-minute error/fatal count scans returned no groups; limited traffic and retention mean this is not an acceptance certification. Compared changes with both changelogs; live public changelog rendered "Background automations paused for safety". Existing Supabase campaign scheduler remains active and last six runs in the preceding 30 minutes were successful, including one after backend READY. No manual cron invocation, migration, provider send or data deletion. Delivery timing and authenticated journey acceptance remain pending.

## Pass 6: unsubscribe and privacy lifecycle review (read-only)

- **SEND-05 / P1, source-confirmed edge case, no current affected row observed:** `unsubscribeByToken` updates by token only when `suppressed_at IS NULL`, then treats any existing token as success. A previously suppressed contact with marketing consent still true (e.g. bounce suppression) can receive successful opt-out feedback without explicitly withdrawing marketing consent; a stale timestamp on an otherwise eligible contact can prevent suppression entirely. Future changes must preserve the first objection timestamp, honor explicit withdrawal atomically regardless of prior suppression reason, and reject unknown/failed updates rather than infer success from existence. Review re-consent and conflicting provider updates and test both JSON and one-click paths with synthetic fixtures. No actual unsubscribe request made.
- Read-only aggregate across production subscribers on December 17: 10,312 rows, zero non-suppressed rows with suppression timestamps, zero suppressed rows without timestamps, zero suppressed rows with marketing consent true, and zero unsubscribe-suppressed rows with non-false marketing consent. These are snapshot consistency checks, not proof that the edge case cannot occur. No identifiers or contact record contents retrieved; no repair performed.
- **SEC-02 / privacy erasure gate remains open:** backend `docs/privacy-erasure.md` explicitly describes the legacy administrative DELETE workflow as non-atomic and records unresolved retention, dispatch coordination, historical audits and minimal suppression/reimport decisions. Do not present the existing endpoint as a complete erasure solution. Inventory IP/geolocation collection and storage, related tables, roles and retention before proposing the smallest safe correction. No production migration or destructive erasure authorized.


### Further source and production aggregate findings (December 17, Pacific time)

- **SEC-03 / P1:** owner-only manual housekeeping `purge_unconfirmed` deletes contacts without a suppression predicate; `purge_inactive` selects candidates who are currently unsuppressed then deletes by ID without revalidating suppression or confirmation. `purge_suppressed` still deletes complaint and bounce rows (including possible mixed opt-out state). Preview is not a reservation; changing age or concurrent records can alter deletion targets. Pause both preview and execute routes after existing auth, remove admin UI controls, preserve stored records. No route invoked on production.
- **SEND-05 and SEC-03 candidate:** backend [#46](https://github.com/benrod3000/newsletter-core/pull/46) performs conditional token-scoped suppression writes, one when suppression timestamp is null and one when it already exists. It preserves first timestamp, promotes explicit opt-out reason to unsubscribe and always withdraws current marketing consent. Success requires a matching update rather than token existence; no deletion. Prior provider event history is untouched. Admin housekeeping is paused, role gates retained. Provider webhook consent epochs, historical reason semantics, and a complete erasure workflow remain separate review gates. Frontend [#60](https://github.com/benrod3000/newsletter/pull/60) replaces guaranteed scheduled time language with earliest processing eligibility and delay caveat while preserving receipt/timing validation; contains coordinated public notes. Neither candidate is approved/deployed yet.
- **SEC-02 / P1, observed retention:** aggregate counts only: 10,312 subscriber rows, zero populated raw IP or user-agent fields; 27 widget submission rows, all 27 have raw IP/user agent and were created more than 90 days ago; 129 audit rows, 126 populated IP/user-agent fields, 113 populated IP rows older than 90 days. Submission contact-history route scopes by current workspace and contact, requires editor, selects raw IP only for owner, and uses private/no-store; network snapshot helper omits raw IP. Legacy widget submission foreign key uses ON DELETE SET NULL, which can retain detached submitted email, location and network data. Confirm active constraints and erasure action separately. Recommend preserving derived approximate geography/source for audience analysis and deciding separate bounded raw IP/user-agent retention for capture and security logs. No TTL selected and no deletion performed.
- **SEC-04 / launch gate:** privacy-page source promises immediate exclusion from all sending, a guarantee against future mail after reimport, and permanent associated-data removal within 30 days of account deletion. These statements are stronger than verified behavior given provider in-flight requests, hard-deletion/erasure/reimport and orphaned submission gaps. Obtain reviewed retention/erasure policy and align code and published commitments; do not claim legal compliance based on this technical audit.


### Approved unsubscribe/housekeeping release verified (December 17, Pacific time)

Owner explicitly approved backend #46 and frontend #60 after CI passed. Final code heads `6dea07e301e5cfd4e6e9e6f254b028fed1fc64d1` (652 tests/87 suites plus full schema, delivery database, typecheck, lint, build and changelog) and `97e3ece4c8de24e858458775e814c4c9bb18ba54` (307 tests/54 suites plus build, lint and changelog). Production backend merge `f933a3050e52835d6aee3dfe6bf6a8bfb3f798dd` READY deployment `dpl_GqqXKF3gHVh1abFipy35o4FDnHgk`, alias newsletter-core.vercel.app; then frontend merge `85a7b2d4a5ed3a533aaa555ed0a117712bf6810f` READY deployment `dpl_GTdxoL226aHKdHwoaNiwWptMjD7i`, alias newsletter.brod3000.com. Both deployment-specific 15-minute error/fatal queries returned no groups (not a traffic/load or health certification). Vercel build warned that Sentry source-map/release upload lacked an auth token; no paid monitoring configured by this work. Compared both deployed commit diffs against both changelogs; live public changelog visibly rendered "Clearer scheduling and opt-out safeguards." Explicit token unsubscribe now persists marketing withdrawal and suppression, preserves first recorded suppression timestamp, and owner-only global bulk housekeeping is paused. Ordinary dashboard contact operations, reviewed broadcasts and Capture Forms are untouched. No migration, manual provider send, live opt-out or deletion test. Authenticated/real delivery acceptance, provider-specific unsubscribe, legacy signup and detailed privacy erasure/retention remain open.

### Proposed retention/erasure design for review (not authorized or implemented)

Production foreign-key metadata confirms `widget_submissions.subscriber_id` uses ON DELETE SET NULL (workspace and widget FKs cascade). Aggregate only: 12 of 27 submission rows currently have no linked subscriber; all 12 have populated raw IP. These may include intentionally unlinked submissions; do not infer why an individual row is detached. Ordinary workspace single/bulk deletion guards current suppression but leaves linked submissions detached. Legacy explicit admin erasure redacts campaign events in a separate query, deletes subscriber, then audits; it does not redact submissions in the same transaction or establish a minimal suppression/reimport contract. No individual data inspected.

Keep existing first-party edge geolocation and explicit optional browser-location share; distinguish estimated vs visitor-supplied data, unknowns and accuracy uncertainty. Raw IP and user agent are separate from derived geography. Recommend a bounded, independently configurable retention period for raw capture network identifiers (start discussion at 90 days), an independently justified security-event retention window, and a separate policy for retained geographic and consent evidence. Never promise that IP identifies a home address, or expose raw network information in reports or exports. Do not add paid enrichment, browser fingerprinting, or external data matching. Make expiry idempotent and bounded, test on disposable local database with synthetic fixtures, then seek specific migration and historical redaction approval. Explicit erasure must handle known linked and independently verified detached submission records, ensure workspace scope, coordinate with active delivery identity, preserve only approved minimal opt-out evidence, and record successful audit transactionally. No retention policy is set yet; no data changes are approved.


### Legacy signup boundary (next release candidate)

- **SEND-06 / P0 candidate, source-confirmed behavior:** legacy backend `/api/subscribe` (separate from current Capture Forms, called from backend `app/page.tsx`) queries duplicate subscriber confirmed state without suppression, updates consent for pending duplicates without verifying update success or guarding suppression, then calls the legacy confirmation-email helper. It accepts caller-supplied lead-title/URL and uses an old per-IP count+insert rate-limit path that fails open on DB error. Review outbound provider configuration, current consent, safety limits and idempotency before supporting this legacy path. Do not invoke the endpoint against production.
- **SEC-05 / P1:** legacy signup calls `geolocateIP` which transmits input IP to a third-party plain HTTP URL; this integration is separate from current first-party Vercel header collection. Backend legacy landing page requests browser location on mount, unlike the current explicit visitor-shared capture form. User wants detailed IP-derived information, not unencrypted external transfer or unsolicited precise-location requests. Prefer first-party header collection; migrate/retire old signup UI and API together only after dependency review and owner approval. Production read-only aggregate `subscribe_attempts`: zero rows, so no recent recorded attempts observed; this does not prove that no external clients use the route. Modern capture forms must remain intact.

- **SEC-06 / P0 candidate:** legacy confirmation `/api/confirm` reads contact location, timezone, locale, campaign/referrer and landing-path values by token, appends those fields to a caller-supplied HTTP(S) lead destination, and embeds it in a tracking-link redirect; the lookup does not select analytics or suppression consent. Confirm actual redirect consumption and signed-tracking requirements before assigning exploit severity. Remove unnecessary personal attributes and bind fulfillment destinations to reviewed server-side configuration; keep proper confirmation for previously-issued links. Do not trigger confirmations, visit generated links, or transfer real contact data. Source review only.

- **IP collection configuration snapshot:** one configured capture form, active and collect_location enabled. All 27 historical submission rows have valid-range coordinates but unknown source and no saved `ip_context`; do not infer that the old coordinates came from IP or reconstruct provenance from raw IP. The modern edge-context path is source-reviewed, not verified through a real submission in this pass. Preserve default-on enrichment for new forms, explicitly optional device geolocation, and unknown states; validate with header fixtures and user-approved non-production/isolated acceptance rather than collecting real visitor data for testing.

## Public links and activity review, December 17

Source baseline `f933a305`. Candidate [backend #48](https://github.com/benrod3000/newsletter-core/pull/48) and [public notes #61](https://github.com/benrod3000/newsletter/pull/61). The owner approved backend #48 and frontend #61 subject to CI. Backend `d07f77e55eb5e5c487a03ca5b880dc3aaaeb54e5` and frontend `5afddd7986ff7c11707bb38fce16d47e8544488a` reached Vercel READY with production aliases. CI passed 666 backend tests in 87 suites and 307 frontend tests in 54 suites, builds, lint, type checks, both changelog checks and backend schema and delivery database checks. Browser verification showed the retired signup notice and both new public changelog entries. Initial deployment-specific error and fatal log queries returned no groups. This is a short observation window. No live email, contact mutation, migration or historical cleanup was performed during verification.

- **Public browser copies, P0 candidate.** The sent campaign web view reads subscriber profile and unsubscribe fields for personalization without a verified recipient relationship. The response depends on merge tags and sender content. No real links or subscriber data were accessed to test this. Candidate uses a generic browser copy, resolves fallback text before sanitizing, excludes subscriber lookups and trackers, and drops the recipient parameter on newly generated browser URLs. Verify generic behavior for historical links, draft rejection and intact email opt-out links.
- **Tracking and location, P1.** Current click handling can replace saved signup or manually entered location with click-location data. Recipient activity attribution also lacked checks for current analytics consent and campaign workspace. Candidate stops click-location writes, signs new attribution, gates tracker issuance and rechecks permission before recording. Test signed and unsigned links, consent withdrawal, workspace mismatch, missing signing key, URL encoding and direct file delivery. No historical location was repaired. Forwarding, scanners and replay still limit the meaning of a recorded event. Concurrent opens and permission changes between read and insert require separate database review.
- **Legacy signup and confirmation.** Candidate closes the standalone entry point and removes the obsolete external IP lookup. Old confirmation URLs lead to review before a conditional update. The old download forwarding path is removed. Modern Capture Forms keep their edge-based location workflow and requested file delivery. External legacy embeds are unverified.
- **Product impact.** Analytics permission defaults to false. Newly captured contacts may generate no tracked opens, clicks or offer claims. Preserve this distinction in audience metrics and review a separate optional permission control before enabling wider attribution. Unsigned HTTP(S) redirects remain for compatibility. No historical deletion, migration or provider delivery test.

## Capture permission and raw network retention review, December 17

Verified release [backend #50](https://github.com/benrod3000/newsletter-core/pull/50) and [frontend #62](https://github.com/benrod3000/newsletter/pull/62). A versioned optional email analytics choice applies on new email subscription inserts. Public repeats and duplicate insert races must preserve saved email and tracking choices. An existing subscriber can withdraw tracking using the email token independently of full unsubscribe. The choice is self-reported on single opt-in forms. It does not verify control of the mailbox. Anonymous impression and form submission counts, location collection, and SMS are separate. Owner-approved #50 and #62 reached Vercel READY on the production domains at backend `ef4697f61e97745183e69d75c711d33cabcfbd7b` and frontend `9239591e8cc014bca95fb0110ef7c2b2066538df`. CI passed 678 backend and 311 frontend tests, type checks, lint, builds, changelog checks, full schema and delivery database validation. Browser checks confirmed both preference actions with a dummy token and the published privacy notice and changelog. Initial deployment-specific error and fatal queries returned no groups. No live signup, email, subscriber updates, schema changes or retention cleanup during verification. The backend build skipped Sentry source map upload because its token was unavailable.

Read-only production snapshot of widget submissions, using aggregate counts only. All 27 had raw IP and user agent, 21 had a referrer, 12 had no linked subscriber, and none had a separate network geography snapshot. All 27 were older than 90 days. None were older than 180 days or missing a creation date. Detachment does not establish why the link is absent. No raw data was returned or changed.

### Repeatable retention impact check

```sql
select count(*) as submissions,
  count(ip_address) as with_ip,
  count(user_agent) as with_agent,
  count(referrer) as with_referrer,
  count(*) filter(where subscriber_id is null) as detached,
  count(*) filter(where created_at is null) as undated,
  count(*) filter(where created_at < now() - interval '90 days' and (ip_address is not null or user_agent is not null)) as older_90,
  count(*) filter(where created_at < now() - interval '180 days' and (ip_address is not null or user_agent is not null)) as older_180,
  count(*) filter(where subscriber_id is null and ip_address is not null) as detached_ip,
  count(ip_context) as network_snapshots
from public.widget_submissions;
```

A 90-day raw IP and user agent policy would currently affect 27 submissions. A 180-day policy would currently affect zero. These are comparisons only. No time limit or cleanup is active. Keep raw identifiers, referrers, derived geography, analytics consent history and opt-out protection separate in any decision. Before implementing expiry, test null and boundary dates, detached submissions, idempotent repeat runs and preservation of contact, consent, source, geography and suppression fields in a disposable database. Do not reconstruct missing location sources. Raw field removal cannot be undone using the application.

## Tagging decision

First-party evidence only by default. Defer social matching and enrichment. Keep custom tags intact. Do not classify existing rows as automated solely by tag text. Define and test provenance, expiry, valid evidence window, role constraints, duplicate handling, partial failure, workspace isolation and consent independence before any migration. Any schema change needs a tracked additive migration, full-schema CI, generated types, security audit and rollout verification. No migration or tag writes are part of this audit setup.

## Finding format and exit

Each finding must record identifier, severity, release SHA, reproduction, expected/actual behavior, evidence type (source/automated/browser/production), affected scope, confidence, smallest correction and a regression or acceptance test. Separate confirmed findings from hypotheses. Review all P0/P1 before release readiness; batch only justified fixes; no speculative product expansion. Verify public and backend changelogs against actual deployments, preserve earlier entries, and record pending verification honestly.
