// https://nuxt.com/docs/api/configuration/nuxt-config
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

  // En producción la caché SWR vive en Cloudflare KV (binding CACHE en wrangler.jsonc)
  $production: {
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
      meta: [{ name: 'theme-color', content: '#0f172a' }],
    },
  },

  css: ['~/assets/css/main.css'],

  // Datos usados por sitemap, robots y schema.org
  // La URL se toma de NUXT_PUBLIC_SITE_URL (obligatoria en producción)
  site: {
    name: 'Ranti Store',
    description: 'Tienda de tecnología en Perú: laptops, celulares, audio y accesorios.',
    defaultLocale: 'es-PE',
  },

  runtimeConfig: {
    public: {
      // Cuenta de demostración (rol demo_admin, solo lectura) mostrada en /login
      demoEmail: '',
      demoPassword: '',
    },
  },

  routeRules: {
    // Catálogo: servido desde caché y regenerado en segundo plano (si Supabase
    // falla, se sigue mostrando la última versión guardada)
    '/': { swr: 600 },
    '/productos': { swr: 600 },
    '/productos/**': { swr: 600 },
    '/admin/**': { ssr: false, robots: false },
    '/cuenta/**': { ssr: false, robots: false },
  },
  compatibilityDate: '2025-07-15',

  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      nodeCompat: true,
    },
  },

  typescript: {
    strict: true,
  },

  eslint: {
    config: { stylistic: true },
  },

  image: {
    // Cambiar a 'cloudflare' o 'cloudinary' cuando haya un proveedor de imágenes
    provider: 'none',
  },

  robots: {
    disallow: ['/admin', '/cuenta', '/login', '/confirmar', '/carrito', '/checkout', '/pedido'],
  },

  schemaOrg: {
    identity: {
      type: 'Organization',
      name: 'Ranti Store',
    },
  },

  sitemap: {
    exclude: ['/admin/**', '/cuenta/**', '/login', '/confirmar', '/carrito', '/checkout', '/pedido/**'],
    sources: ['/api/__sitemap__/urls'],
  },

  supabase: {
    // Solo estas rutas exigen sesión; el catálogo es público
    redirectOptions: {
      login: '/login',
      callback: '/confirmar',
      include: ['/admin(/*)?', '/cuenta(/*)?'],
      saveRedirectToCookie: true,
    },
    types: '~~/shared/types/database.ts',
  },
})
