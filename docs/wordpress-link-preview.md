# WordPress.com linking preview

Use a dedicated HTTPS dashboard and API with a disposable database and test mail. Leave production disabled.

## Check routing before registration

Use a separate preview pair. Set WORDPRESS_LINK_PREFLIGHT=true on both servers, WORDPRESS_LINK_ORIGIN to the HTTPS dashboard origin on both, and WORDPRESS_LINK_API_ORIGIN to the separate API origin on the dashboard server. Leave linking and the frontend flag off. This check requires no WordPress credentials, mail or database connection.

Deploy the isolated branches and run `node scripts/wp-preflight.mjs https://your-preview.example` with the actual dashboard origin. The script tests a synthetic cancellation, verifies the exact return location and checks that the dashboard rejects account actions. It never follows redirects. A platform login page or SPA fallback fails the check. The printed URL is the application callback, not a successful provider sign-in.

## Verify the real provider

1. Apply the draft identity migration to the disposable database. Set WORDPRESS_LINK_ORIGIN on both services to the exact dashboard origin without a trailing slash.
2. Set WORDPRESS_LINK_API_ORIGIN on the dashboard server to the separate backend HTTPS origin. Keep the client secret exclusively on the backend.
3. Register the dashboard origin followed by /api/auth/wordpress/link as the WordPress.com callback. Set WORDPRESS_CLIENT_ID and WORDPRESS_CLIENT_SECRET on the backend.
4. Remove WORDPRESS_LINK_PREFLIGHT on both servers. Enable WORDPRESS_LINK_ENABLED=true on both servers and VITE_WORDPRESS_LINK=true in the dashboard build. Redeploy the isolated preview.
5. In Settings > Security, confirm a matching test identity, cancel once, then link. Refresh and check Linked. Test unlink separately. Check password and email-only members with two-factor authentication enabled.

The browser should receive a host-only HttpOnly cookie from the dashboard. Disable both server flags and rebuild without the client flag to close access. Do not record callback URLs, cookies, codes or credentials in logs or screenshots.
