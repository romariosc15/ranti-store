<script setup lang="ts">
import { listCategories, listProducts } from '~/services/catalog'

const client = useSupabaseClient()
const route = useRoute()

const category = computed(() => (typeof route.query.categoria === 'string' ? route.query.categoria : undefined))
const search = computed(() => (typeof route.query.q === 'string' ? route.query.q : undefined))

const { data, error } = await useAsyncData(
  'catalog',
  async () => {
    const [categories, products] = await Promise.all([
      listCategories(client),
      listProducts(client, { category: category.value, search: search.value }),
    ])
    return { categories, products }
  },
  { watch: [category, search] },
)

throwIfUnavailable(error)

const currentCategory = computed(() => data.value?.categories.find(c => c.slug === category.value))
const heading = computed(() => currentCategory.value?.name ?? 'Todos los productos')

useSeoMeta({
  title: () => heading.value,
  description: () => currentCategory.value?.description ?? 'Catálogo completo de tecnología de Ranti Store.',
})

useSchemaOrg([
  defineBreadcrumb({
    itemListElement: [
      { name: 'Inicio', item: '/' },
      { name: 'Productos', item: '/productos' },
      ...(currentCategory.value ? [{ name: currentCategory.value.name }] : []),
    ],
  }),
])

const searchText = ref(search.value ?? '')
function submitSearch() {
  navigateTo({ query: { ...route.query, q: searchText.value || undefined } })
}
</script>

<template>
  <div class="grid md:grid-cols-[220px_1fr] gap-8">
    <aside aria-labelledby="filters-title">
      <h2
        id="filters-title"
        class="font-semibold mb-3"
      >
        Categorías
      </h2>
      <ul class="space-y-1 text-sm">
        <li>
          <NuxtLink
            to="/productos"
            :aria-current="!category ? 'page' : undefined"
            class="hover:text-primary aria-[current=page]:font-semibold aria-[current=page]:text-primary"
          >
            Todas
          </NuxtLink>
        </li>
        <li
          v-for="c in data?.categories"
          :key="c.id"
        >
          <NuxtLink
            :to="{ query: { categoria: c.slug } }"
            :aria-current="category === c.slug ? 'page' : undefined"
            class="hover:text-primary aria-[current=page]:font-semibold aria-[current=page]:text-primary"
          >
            {{ c.name }}
          </NuxtLink>
        </li>
      </ul>
    </aside>

    <section aria-labelledby="catalog-title">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1
          id="catalog-title"
          class="text-2xl font-bold"
        >
          {{ heading }}
        </h1>
        <form
          role="search"
          class="flex gap-2"
          @submit.prevent="submitSearch"
        >
          <UInput
            v-model="searchText"
            type="search"
            placeholder="Buscar productos"
            aria-label="Buscar productos"
            icon="i-lucide-search"
          />
          <UButton
            type="submit"
            label="Buscar"
          />
        </form>
      </div>

      <p
        class="text-sm text-muted mb-4"
        aria-live="polite"
      >
        {{ data?.products.length ?? 0 }} productos
      </p>

      <ul
        v-if="data?.products.length"
        class="grid grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <li
          v-for="product in data.products"
          :key="product.id"
        >
          <ProductCard :product="product" />
        </li>
      </ul>
      <p
        v-else
        class="text-muted"
      >
        No encontramos productos con esos filtros.
      </p>
    </section>
  </div>
</template>
