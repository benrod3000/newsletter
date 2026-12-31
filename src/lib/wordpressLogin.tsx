// Keep ordinary builds free of the continuation route and its lazy chunk.
export const wordpressLoginEnabled =
  (import.meta.env.MODE === 'wordpress-preview' &&
    import.meta.env.VITE_WORDPRESS_PREVIEW === 'true' &&
    window.location.protocol === 'https:' &&
    import.meta.env.VITE_API_URL === window.location.origin) ||
  (import.meta.env.MODE === 'production' &&
    import.meta.env.VITE_WORDPRESS_LOGIN_ENABLED === 'true' &&
    window.location.origin === 'https://newsletter.brod3000.com' &&
    import.meta.env.VITE_API_URL === 'https://newsletter-core.vercel.app')
