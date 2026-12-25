# RC1 preview verification

An unconfigured Vercel preview uses a reserved invalid API host. Static rendering can be checked there. Login and form submission require an isolated test API.

1. Use a disposable database with the RC1 migrations and synthetic contacts. Keep production credentials out of Preview. Disable live provider access and enable sandbox mode.
2. Configure only the release branch preview with its isolated API URL. Check the frontend connection policy, API origin allowlist and preview authentication. Rebuild both previews.
3. Inspect the compiled dashboard and public form destinations. Verify neither points to production or localhost before submitting.
4. Use synthetic data to test sign-in, opt-out preservation, one labeled form with file fallback, Atlas list counts and campaign review. Confirm no external sends and compare desktop and phone layouts.
5. Before any production rollout, verify the migration, review privacy and rollback requirements, and obtain release approval. A green build does not establish end-to-end readiness.
