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
| SEC-01 | P1 candidate | Export endpoint uses workspace authentication without a visible explicit export-role guard in inspected handler. Verify actual wrapper policy, role expectations and personal-data permissions; do not call an intended capability a vulnerability without evidence. |
| SEC-02 | P1 candidate | Raw IP retention, orphaned submissions and end-to-end erasure need verification. Review data minimization and role restrictions. |
| OPS-01 | P2 | Temporary exact preview-origin authorization is deployed. Once preview QA is retired, remove configuration in a deliberate backend release and verify CORS policy. |
| UX-01 | P1/P2 pending | Authenticated mobile/desktop rendering and core flows not verified. Grade only after actual browser evidence. |

## Tagging decision

First-party evidence only by default. Defer social matching and enrichment. Keep custom tags intact. Do not classify existing rows as automated solely by tag text. Define and test provenance, expiry, valid evidence window, role constraints, duplicate handling, partial failure, workspace isolation and consent independence before any migration. Any schema change needs a tracked additive migration, full-schema CI, generated types, security audit and rollout verification. No migration or tag writes are part of this audit setup.

## Finding format and exit

Each finding must record identifier, severity, release SHA, reproduction, expected/actual behavior, evidence type (source/automated/browser/production), affected scope, confidence, smallest correction and a regression or acceptance test. Separate confirmed findings from hypotheses. Review all P0/P1 before release readiness; batch only justified fixes; no speculative product expansion. Verify public and backend changelogs against actual deployments, preserve earlier entries, and record pending verification honestly.
