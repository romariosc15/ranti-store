// https://nuxt.com/docs/api/configuration/nuxt-config

// Identificador único de cada build. Invalida la caché de páginas en cada
// despliegue: sin él, Cloudflare KV seguiría sirviendo HTML de la versión
// anterior que apunta a archivos JavaScript que ya no existen (404).
const BUILD_ID = Date.now().toString(36)
// El grupo con el BUILD_ID hace que tras un despliegue las copias viejas ni
// siquiera se encuentren (con solo `integrity`, el primer visitante recibiría
// una vez la copia vieja mientras se regenera).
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

  // En producción la caché SWR vive en Cloudflare KV (binding CACHE en wrangler.jsonc)
  $production: {
    // Catálogo servido desde caché y regenerado en segundo plano (si Supabase
    // falla, se sigue mostrando la última versión guardada). Solo en producción:
    // en desarrollo serviría HTML viejo que no coincide con el código nuevo.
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

  // Datos usados por sitemap, robots y schema.org
  // La URL se toma de NUXT_PUBLIC_SITE_URL (obligatoria en producción)
  site: {
    name: 'Ranti Store',
    description: 'Tienda de tecnología en Perú: laptops, celulares, audio y accesorios.',
    defaultLocale: 'es-PE',
  },

  // La tienda se diseñó en modo claro (estilo Lumera); el oscuro sigue disponible
  colorMode: {
    preference: 'light',
  },

  runtimeConfig: {
    public: {
      // Cuenta de demostración (rol demo_admin, solo lectura) mostrada en /login
      demoEmail: '',
      demoPassword: '',
      // Contacto mostrado en el header, footer y botón flotante (vacío = se oculta)
      whatsappNumber: '', // formato internacional sin "+", p. ej. 51987654321
      contactPhone: '',
      // Dominio canónico (NUXT_PUBLIC_SITE_URL); también lo usa la redirección
      // de direcciones alternativas en server/middleware/canonical-domain.ts
      siteUrl: '',
      contactEmail: 'hola@ranti.pe',
      businessHours: 'Lunes a sábado de 9:00 a. m. a 7:00 p. m.',
      // Datos del proveedor (obligatorios en el Libro de Reclamaciones).
      // Valores de demostración: reemplazar con los datos reales del cliente.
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
