<script setup lang="ts">
import { getProductsByIds } from '~/services/catalog'
import { useFavoritesStore } from '~/stores/favorites'

useSeoMeta({ title: 'Mis favoritos', description: 'Los productos que guardaste en Ranti Store.', robots: 'noindex' })

const client = useSupabaseClient()
const favorites = useFavoritesStore()

const ids = computed(() => [...favorites.ids])

// Favorites live in localStorage, so products are loaded in the browser with
// current prices and stock
const { data: products, status, error } = useAsyncData(
  'favorite-products',
  async () => {
    const requested = ids.value
    const list = await getProductsByIds(client, requested)
    // Forget products that were unpublished or deleted since they were saved
    const found = new Set(list.map(p => p.id))
    for (const id of requested) if (!found.has(id)) favorites.remove(id)
    return list
  },
  { server: false, default: () => [], watch: [ids] },
)
</script>

<template>
  <div>
    <PageHeader
      title="Mis favoritos"
      description="Los productos que guardaste con el corazón. Se guardan en este navegador."
      :breadcrumbs="[{ label: 'Inicio', to: '/' }, { label: 'Favoritos' }]"
    />

    <div class="container-ranti py-8 min-h-96">
      <ClientOnly>
        <div
          v-if="favorites.count === 0"
          class="rounded-2xl bg-surface py-16 text-center space-y-4"
        >
          <UIcon
            name="i-lucide-heart"
            class="size-12 text-dimmed"
            aria-hidden="true"
          />
          <p class="font-semibold">
            Aún no tienes favoritos
          </p>
          <p class="text-muted max-w-md mx-auto">
            Toca el corazón en cualquier producto para guardarlo aquí y encontrarlo después.
          </p>
          <UButton
            to="/productos"
            label="Ver productos"
          />
        </div>

        <template v-else>
          <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
            <p
              class="text-sm text-muted"
              aria-live="polite"
            >
              {{ favorites.count }} {{ favorites.count === 1 ? 'producto guardado' : 'productos guardados' }}
            </p>
            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-trash-2"
              label="Vaciar favoritos"
              @click="favorites.clear()"
            />
          </div>

          <UAlert
            v-if="error"
            color="error"
            variant="soft"
            title="No pudimos cargar tus favoritos"
            description="Revisa tu conexión y recarga la página."
          />

          <p
            v-else-if="status === 'pending' && !products.length"
            class="py-16 text-center text-muted"
            role="status"
          >
            Cargando tus favoritos…
          </p>

          <ul
            v-else
            class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4"
          >
            <li
              v-for="product in products"
              :key="product.id"
            >
              <ProductCard :product="product" />
            </li>
          </ul>
        </template>

        <template #fallback>
          <p
            class="py-16 text-center text-muted"
            role="status"
          >
            Cargando tus favoritos…
          </p>
        </template>
      </ClientOnly>
    </div>
  </div>
</template>
