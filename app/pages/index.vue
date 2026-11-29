<script setup lang="ts">
import { listActiveBanners, listProducts } from '~/services/catalog'

const client = useSupabaseClient()

const { data, error } = await useAsyncData('home', async () => {
  const [banners, featured] = await Promise.all([
    listActiveBanners(client),
    listProducts(client, { limit: 8 }),
  ])
  return { banners, featured }
})

// Responder 503 (en vez de una página vacía) evita que la caché SWR guarde una
// portada sin datos: si Supabase falla, se sigue sirviendo la última versión buena.
throwIfUnavailable(error)

useSeoMeta({
  title: 'Tecnología en Perú',
  description: 'Laptops, celulares, audio y accesorios con envío a todo el Perú. Paga con tarjeta, Yape o Mercado Pago.',
})

useSchemaOrg([defineWebSite({ name: 'Ranti Store' }), defineWebPage()])
</script>

<template>
  <div class="space-y-12">
    <section
      aria-labelledby="hero-title"
      class="rounded-xl bg-elevated px-6 py-12 md:px-12"
    >
      <h1
        id="hero-title"
        class="text-3xl md:text-5xl font-bold max-w-2xl"
      >
        {{ data?.banners[0]?.title ?? 'Tecnología que te acompaña' }}
      </h1>
      <p class="mt-4 text-lg text-muted max-w-xl">
        {{ data?.banners[0]?.subtitle ?? 'Laptops, celulares y accesorios con envío a todo el Perú.' }}
      </p>
      <UButton
        :to="data?.banners[0]?.link ?? '/productos'"
        size="lg"
        class="mt-6"
        label="Ver productos"
        trailing-icon="i-lucide-arrow-right"
      />
    </section>

    <section aria-labelledby="featured-title">
      <h2
        id="featured-title"
        class="text-2xl font-bold mb-6"
      >
        Destacados
      </h2>
      <ul
        v-if="data?.featured.length"
        class="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        <li
          v-for="product in data.featured"
          :key="product.id"
        >
          <ProductCard :product="product" />
        </li>
      </ul>
      <p
        v-else
        class="text-muted"
      >
        Pronto tendremos productos disponibles.
      </p>
    </section>
  </div>
</template>
