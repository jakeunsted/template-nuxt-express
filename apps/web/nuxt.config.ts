import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: true },
  css: ['~/assets/main.css'],
  build: { transpile: ['@app/shared'] },
  vite: { plugins: [tailwindcss()] },
  app: { head: { htmlAttrs: { lang: 'en' } } },

  // Server only. Override with NUXT_API_URL, NUXT_TRUST_PROXY and NUXT_SITE_URL.
  runtimeConfig: {
    apiUrl: 'http://localhost:3001',
    trustProxy: 0,
    siteUrl: '',
  },

  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    },
  },
});
