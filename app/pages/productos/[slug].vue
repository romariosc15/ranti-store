<script setup lang="ts">
import { getProductBySlug } from '~/services/catalog'

const client = useSupabaseClient()
const route = useRoute()
const slug = String(route.params.slug)

const { data: product, error } = await useAsyncData(
  `product-${slug}`,
  () => getProductBySlug(client, slug),
)

throwIfUnavailable(error)
if (!product.value) {
  throw createError({ statusCode: 404, statusMessage: 'Producto no encontrado' })
}

const p = product.value
const discount = discountPercent(p.price_cents, p.compare_at_cents)
const igv = splitIGV(p.price_cents)
const specs = Object.entries((p.specs ?? {}) as Record<string, string>)

useSeoMeta({
  title: p.name,
  description: p.description ?? `${p.name} en Ranti Store`,
  ogType: 'website',
  ogImage: p.images[0],
})

// Datos estructurados: precio, disponibilidad y marca en los resultados de Google
useSchemaOrg([
  defineProduct({
    name: p.name,
    description: p.description ?? undefined,
    image: p.images.length ? p.images : undefined,
    sku: String(p.id),
    brand: p.brand ? { '@type': 'Brand', 'name': p.brand.name } : undefined,
    offers: {
      price: (p.price_cents / 100).toFixed(2),
      priceCurrency: 'PEN',
      availability: p.stock > 0 ? 'InStock' : 'OutOfStock',
    },
  }),
  defineBreadcrumb({
    itemListElement: [
      { name: 'Inicio', item: '/' },
      { name: 'Productos', item: '/productos' },
      ...(p.category ? [{ name: p.category.name, item: `/productos?categoria=${p.category.slug}` }] : []),
      { name: p.name },
    ],
  }),
])
</script>

<template>
  <article class="space-y-8">
    <nav aria-label="Migas de pan">
      <ol class="flex flex-wrap gap-2 text-sm text-muted">
        <li>
          <NuxtLink
            to="/"
            class="hover:text-primary"
          >Inicio</NuxtLink> /
        </li>
        <li>
          <NuxtLink
            to="/productos"
            class="hover:text-primary"
          >Productos</NuxtLink> /
        </li>
        <li
          v-if="p.category"
        >
          <NuxtLink
            :to="`/productos?categoria=${p.category.slug}`"
            class="hover:text-primary"
          >
            {{ p.category.name }}
          </NuxtLink> /
        </li>
        <li aria-current="page">
          {{ p.name }}
        </li>
      </ol>
    </nav>

    <div class="grid md:grid-cols-2 gap-8">
      <div class="aspect-square rounded-xl bg-elevated flex items-center justify-center overflow-hidden">
        <NuxtImg
          v-if="p.images[0]"
          :src="p.images[0]"
          :alt="p.name"
          width="800"
          height="800"
          fetchpriority="high"
        />
        <UIcon
          v-else
          name="i-lucide-cpu"
          class="size-32 text-dimmed"
          aria-hidden="true"
        />
      </div>

      <div class="space-y-4">
        <p
          v-if="p.brand"
          class="text-sm uppercase tracking-wide text-muted"
        >
          {{ p.brand.name }}
        </p>
        <h1 class="text-3xl font-bold">
          {{ p.name }}
        </h1>
        <p class="text-muted">
          {{ p.description }}
        </p>

        <div class="flex items-baseline gap-3">
          <p class="text-3xl font-bold">
            {{ formatPEN(p.price_cents) }}
          </p>
          <template v-if="discount">
            <p class="text-muted line-through">
              <span class="sr-only">Precio anterior:</span>
              {{ formatPEN(p.compare_at_cents!) }}
            </p>
            <UBadge
              :label="`-${discount}%`"
              variant="soft"
            />
          </template>
        </div>
        <p class="text-sm text-muted">
          Incluye IGV ({{ formatPEN(igv.igvCents) }})
        </p>

        <p :class="p.stock > 0 ? 'text-success' : 'text-error'">
          {{ p.stock > 0 ? `En stock (${p.stock} disponibles)` : 'Agotado' }}
        </p>

        <UButton
          size="xl"
          block
          icon="i-lucide-shopping-cart"
          label="Agregar al carrito"
          :disabled="p.stock === 0"
        />
      </div>
    </div>

    <section
      v-if="specs.length"
      aria-labelledby="specs-title"
    >
      <h2
        id="specs-title"
        class="text-xl font-bold mb-4"
      >
        Especificaciones
      </h2>
      <table class="w-full text-sm border border-default rounded-lg overflow-hidden">
        <caption class="sr-only">
          Especificaciones técnicas de {{ p.name }}
        </caption>
        <tbody>
          <tr
            v-for="[key, value] in specs"
            :key="key"
            class="border-b border-default last:border-0"
          >
            <th
              scope="row"
              class="text-left font-medium p-3 bg-elevated w-1/3"
            >
              {{ key }}
            </th>
            <td class="p-3">
              {{ value }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </article>
</template>
