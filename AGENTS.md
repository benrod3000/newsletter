# Veloce Frontend

React 19 + Vite 8 SPA. Tailwind CSS v4 (CSS-first config). Zustand for auth state. React Router v7. GSAP for animations. Leaflet for maps.

## Key files

- `src/lib/api.ts` - Axios client, all API calls go through here
- `src/stores/authStore.js` - Zustand store, JWT token management
- `src/components/CommandPalette.jsx` - Cmd+K search
- `src/components/GeoFilter.jsx` - Multi-ZIP radius filter with Leaflet map
- `src/layouts/DashboardLayout.jsx` - Sidebar navigation

## Design system

Brutalist: `#f5f5f0` background, 3px black borders, no rounded corners. Bebas Neue headings. Yellow `#f5e642` CTAs. Green `#2f7f5f` data accents.

## Conventions

- New files should be `.tsx` (TypeScript migration in progress)
- API calls: always use helpers from `../../lib/api`, never raw fetch
- State: Zustand for auth, local useState for page state

## Release documentation is part of shipping

Public release notes live in `src/data/changelog.js`; coordinate with `benrod3000/newsletter-core/CHANGELOG.md` for backend changes.

For each meaningful release:

1. Implement the change and add regression tests where practical.
2. Add a concise dated changelog entry in the same PR. Describe the intended user-visible behavior in the public notes; describe technical changes and rollout constraints in backend notes. Preserve existing entries. Follow September 19 and 20, 2026 for public notes. Keep same-day updates together in separate dated entries, with one descriptive headline per change, a short explanation of the problem and fix, and optional bullets for practical details. Never include secrets, customer data, exploit instructions or unverified performance claims.
3. If release notes must wait for a coordinated deployment, link an existing follow-up PR or issue in the PR body using `Changelog: follow-up https://github.com/benrod3000/newsletter/pull/123 - reason` (either repository is allowed). Update the linked item after verification. For genuinely internal changes with no release-note value, use `Changelog: not needed - specific reason`. Tests-only and docs-only changes do not need a new entry.
4. Run CI, merge only approved changes, and confirm the exact production deployment SHA and READY status on Vercel. Do not describe a pending deployment as live. If deployment fails, record the failure and correct the release note status.
5. Before finishing a development session, compare all newly deployed commits across both repositories against both changelogs. Update missing notes, verify the public changelog deployment, and report pending items or blockers explicitly. If unable to verify deployment, do not claim it shipped.
6. Keep the weekly reminder as a safety net, not a substitute for the release checklist.

The Changelog check flags runtime changes without a note or a documented exception. Passing it is not proof that a release was deployed or that the note is accurate; review the content and production status separately.
