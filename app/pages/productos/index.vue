<script setup lang="ts">
import { listBrands, listProducts, SORT_OPTIONS, type SortKey } from '~/services/catalog'

const client = useSupabaseClient()
const route = useRoute()
// No await: the header already loaded the categories (same key, same payload)
const { data: categories } = useCategories()

function queryString(key: string) {
  const v = route.query[key]
  return typeof v === 'string' && v ? v : undefined
}

const category = computed(() => queryString('categoria'))
const brand = computed(() => queryString('marca'))
const search = computed(() => queryString('q'))
const onSale = computed(() => route.query.ofertas === '1')
const sort = computed<SortKey>(() => {
  const s = queryString('orden')
  return s && s in SORT_OPTIONS ? (s as SortKey) : 'relevancia'
})

const { data, error } = await useAsyncData(
  'catalog',
  async () => {
    const [brands, products] = await Promise.all([
      listBrands(client),
      listProducts(client, {
        category: category.value,
        brand: brand.value,
        search: search.value,
        onSale: onSale.value,
        sort: sort.value,
      }),
    ])
    return { brands, products }
  },
  { watch: [category, brand, search, onSale, sort] },
)

throwIfUnavailable(error)

const currentCategory = computed(() => categories.value.find(c => c.slug === category.value))
const currentBrand = computed(() => data.value?.brands.find(b => b.slug === brand.value))
const heading = computed(() => {
  if (search.value) return `Resultados para “${search.value}”`
  if (onSale.value) return 'Ofertas'
  return currentCategory.value?.name ?? currentBrand.value?.name ?? 'Todos los productos'
})

useSeoMeta({
  title: () => heading.value,
  description: () => currentCategory.value?.description ?? 'Catálogo de tecnología de Ranti Store con envío a todo el Perú.',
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

// Changing one filter keeps the others
function setFilter(key: string, value: string | undefined) {
  navigateTo({ query: { ...route.query, [key]: value || undefined } })
}

const sortItems = Object.entries(SORT_OPTIONS).map(([value, o]) => ({ label: o.label, value }))
const sortModel = computed({
  get: () => sort.value,
  set: v => setFilter('orden', v === 'relevancia' ? undefined : v),
})

const activeFilters = computed(() => [
  currentCategory.value && { key: 'categoria', label: currentCategory.value.name },
  currentBrand.value && { key: 'marca', label: currentBrand.value.name },
  onSale.value && { key: 'ofertas', label: 'En oferta' },
  search.value && { key: 'q', label: `“${search.value}”` },
].filter(Boolean) as { key: string, label: string }[])

const filtersOpen = ref(false)
</script>

<template>
  <div>
    <PageHeader
      :title="heading"
      :breadcrumbs="[
        { label: 'Inicio', to: '/' },
        { label: 'Productos', to: currentCategory || currentBrand || onSale || search ? '/productos' : undefined },
        ...(heading !== 'Todos los productos' ? [{ label: heading }] : []),
      ]"
    />

    <div class="container-ranti py-8 grid gap-8 lg:grid-cols-[260px_1fr]">
      <!-- Filters -->
      <aside
        aria-labelledby="filters-title"
        class="lg:block"
        :class="filtersOpen ? 'block' : 'hidden'"
      >
        <div class="rounded-2xl border border-default p-5 space-y-6 lg:sticky lg:top-4">
          <h2
            id="filters-title"
            class="font-bold text-lg"
          >
            Filtros
          </h2>

          <fieldset>
            <legend class="font-semibold mb-2">
              Categoría
            </legend>
            <ul class="space-y-1 text-sm">
              <li>
                <button
                  type="button"
                  class="w-full rounded-md px-2 py-1.5 text-left hover:bg-elevated"
                  :class="!category && 'bg-primary/10 font-semibold text-primary'"
                  :aria-pressed="!category"
                  @click="setFilter('categoria', undefined)"
                >
                  Todas
                </button>
              </li>
              <li
                v-for="c in categories"
                :key="c.id"
              >
                <button
                  type="button"
                  class="w-full rounded-md px-2 py-1.5 text-left hover:bg-elevated"
                  :class="category === c.slug && 'bg-primary/10 font-semibold text-primary'"
                  :aria-pressed="category === c.slug"
                  @click="setFilter('categoria', c.slug)"
                >
                  {{ c.name }}
                </button>
              </li>
            </ul>
          </fieldset>

          <fieldset>
            <legend class="font-semibold mb-2">
              Marca
            </legend>
            <ul class="space-y-1 text-sm">
              <li
                v-for="b in data?.brands"
                :key="b.id"
              >
                <button
                  type="button"
                  class="w-full rounded-md px-2 py-1.5 text-left hover:bg-elevated"
                  :class="brand === b.slug && 'bg-primary/10 font-semibold text-primary'"
                  :aria-pressed="brand === b.slug"
                  @click="setFilter('marca', brand === b.slug ? undefined : b.slug)"
                >
                  {{ b.name }}
                </button>
              </li>
            </ul>
          </fieldset>

          <USwitch
            :model-value="onSale"
            label="Solo ofertas"
            @update:model-value="v => setFilter('ofertas', v ? '1' : undefined)"
          />
        </div>
      </aside>

      <section aria-labelledby="results-title">
        <h2
          id="results-title"
          class="sr-only"
        >
          Resultados
        </h2>
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p
            class="text-sm text-muted"
            aria-live="polite"
          >
            {{ data?.products.length ?? 0 }} productos
          </p>
          <div class="flex items-center gap-2">
            <UButton
              class="lg:hidden"
              variant="outline"
              icon="i-lucide-sliders-horizontal"
              :label="filtersOpen ? 'Ocultar filtros' : 'Filtros'"
              :aria-expanded="filtersOpen"
              @click="filtersOpen = !filtersOpen"
            />
            <USelect
              v-model="sortModel"
              :items="sortItems"
              aria-label="Ordenar por"
              class="w-56"
            />
          </div>
        </div>

        <ul
          v-if="activeFilters.length"
          class="flex flex-wrap gap-2 mb-4"
          aria-label="Filtros activos"
        >
          <li
            v-for="f in activeFilters"
            :key="f.key"
          >
            <UButton
              size="sm"
              variant="soft"
              trailing-icon="i-lucide-x"
              :label="f.label"
              :aria-label="`Quitar filtro ${f.label}`"
              @click="setFilter(f.key, undefined)"
            />
          </li>
          <li>
            <UButton
              size="sm"
              variant="link"
              color="neutral"
              label="Limpiar todo"
              to="/productos"
            />
          </li>
        </ul>

        <ul
          v-if="data?.products.length"
          class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4"
        >
          <li
            v-for="(product, index) in data.products"
            :key="product.id"
          >
            <ProductCard
              :product="product"
              :priority="index < 4"
            />
          </li>
        </ul>
        <div
          v-else
          class="rounded-2xl bg-surface py-16 text-center space-y-3"
        >
          <UIcon
            name="i-lucide-search-x"
            class="size-12 text-dimmed"
            aria-hidden="true"
          />
          <p class="font-semibold">
            No encontramos productos con esos filtros
          </p>
          <UButton
            to="/productos"
            label="Ver todo el catálogo"
          />
        </div>
      </section>
    </div>
  </div>
</template>
