// https://nuxt.com/docs/api/configuration/nuxt-config

// Unique identifier for every build. Invalidates the page cache on every
// deploy: without it, Cloudflare KV would keep serving HTML from the previous
// version that points to JavaScript files that no longer exist (404).
const BUILD_ID = Date.now().toString(36)
// Putting the BUILD_ID in the group means old copies are not even found after
// a deploy (with `integrity` alone, the first visitor would still get the old
// copy once while it is regenerated).
const pageCache = { swr: true, maxAge: 600, integrity: BUILD_ID, group: `pages-${BUILD_ID}` }

export default defineNuxtConfig({

  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxt/image',
    '@pinia/nuxt',
    '@nuxtjs/supabase',
    '@nuxtjs/robots',
    '@nuxtjs/sitemap',
    'nuxt-schema-org',
    '@nuxt/test-utils/module',
  ],

  // In production the SWR cache lives in Cloudflare KV (CACHE binding in wrangler.jsonc)
  $production: {
    // Catalog served from cache and regenerated in the background (if Supabase
    // fails, the last saved version keeps being shown). Production only: in
    // development it would serve stale HTML that does not match the new code.
    routeRules: {
      '/': { cache: pageCache },
      '/productos': { cache: pageCache },
      '/productos/**': { cache: pageCache },
    },
    nitro: {
      storage: {
        cache: { driver: 'cloudflare-kv-binding', binding: 'CACHE' },
      },
    },
  },
  devtools: { enabled: true },

  app: {
    head: {
      htmlAttrs: { lang: 'es-PE' },
      titleTemplate: '%s · Ranti Store',
      meta: [{ name: 'theme-color', content: '#2563eb' }],
    },
  },

  css: ['~/assets/css/main.css'],

  // Data used by the sitemap, robots and schema.org
  // The URL comes from NUXT_PUBLIC_SITE_URL (required in production)
  site: {
    name: 'Ranti Store',
    description: 'Tienda de tecnología en Perú: laptops, celulares, audio y accesorios.',
    defaultLocale: 'es-PE',
  },

  // The store was designed in light mode (Lumera style); dark mode is still available
  colorMode: {
    preference: 'light',
  },

  runtimeConfig: {
    // Server only: transactional emails through Resend (NUXT_RESEND_API_KEY).
    // Empty = emails are logged instead of sent.
    resendApiKey: '',
    public: {
      // Demo account (demo_admin role, read-only) shown on /login
      demoEmail: '',
      demoPassword: '',
      // Contact info shown in the header, footer and floating button (empty = hidden)
      whatsappNumber: '', // international format without "+", e.g. 51987654321
      contactPhone: '',
      // Canonical domain (NUXT_PUBLIC_SITE_URL); also used by the redirect of
      // alternative addresses in server/middleware/canonical-domain.ts
      siteUrl: '',
      contactEmail: 'contact@ranti.jaimesarmiento.dev',
      businessHours: 'Lunes a sábado de 9:00 a. m. a 7:00 p. m.',
      // Seller details (required in the Libro de Reclamaciones complaints book).
      // Demo values: replace them with the client's real details.
      companyName: 'Ranti Store S.A.C. (empresa de demostración)',
      companyRuc: '20XXXXXXXXX',
      companyAddress: 'Av. Ejemplo 123, Miraflores, Lima, Perú',
    },
  },

  routeRules: {
    '/admin/**': { ssr: false, robots: false },
    '/cuenta/**': { ssr: false, robots: false },
  },
  compatibilityDate: '2025-07-15',

  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      nodeCompat: true,
    },
    // Scheduled tasks (server/tasks). Cloudflare fires the cron declared in
    // wrangler.jsonc and Nitro runs the tasks bound to that same expression.
    experimental: { tasks: true },
    scheduledTasks: {
      '*/15 * * * *': ['stock:notify'],
    },
  },

  typescript: {
    strict: true,
  },

  eslint: {
    config: { stylistic: true },
  },

  image: {
    // Switch to 'cloudflare' or 'cloudinary' once there is an image provider
    provider: 'none',
  },

  robots: {
    disallow: ['/admin', '/cuenta', '/login', '/recuperar', '/nueva-clave', '/confirmar', '/carrito', '/checkout', '/pedido', '/comparar'],
  },

  schemaOrg: {
    identity: {
      type: 'Organization',
      name: 'Ranti Store',
    },
  },

  sitemap: {
    exclude: ['/admin/**', '/cuenta/**', '/login', '/recuperar', '/nueva-clave', '/confirmar', '/carrito', '/checkout', '/pedido/**', '/comparar'],
    sources: ['/api/__sitemap__/urls'],
  },

  supabase: {
    // Only these routes require a session; the catalog is public
    redirectOptions: {
      login: '/login',
      callback: '/confirmar',
      include: ['/admin(/*)?', '/cuenta(/*)?'],
      saveRedirectToCookie: true,
    },
    types: '~~/shared/types/database.ts',
  },
})
