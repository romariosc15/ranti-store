<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { listCategories } from '~/services/catalog'
import { countWaitingByProduct } from '~/services/analytics'
import {
  listAdminProducts,
  PRODUCTS_PAGE_SIZE,
  setProductPublished,
  type AdminProductFilters,
  type AdminProductRow,
} from '~/services/admin-products'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Productos' })
useSeoMeta({ title: 'Productos' })

const client = useSupabaseClient()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const mediaUrl = useMediaUrl()
const { isReadOnly } = useStaff()

// Filters live in the URL, so a filtered list can be shared or reloaded
const queryString = (key: string) => typeof route.query[key] === 'string' ? route.query[key] as string : undefined
const page = computed(() => Math.max(1, Number(route.query.pagina) || 1))
const search = ref(queryString('q') ?? '')

function setQuery(patch: Record<string, string | undefined>) {
  const query = Object.fromEntries(
    Object.entries({ ...route.query, ...patch }).filter(([, value]) => Boolean(value)),
  )
  router.replace({ query })
}

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(search, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => setQuery({ q: value.trim() || undefined, pagina: undefined }), 300)
})

const { data: categories } = await useAsyncData('admin-categories', () => listCategories(client), { default: () => [] })
const categoryName = computed(() => new Map(categories.value.map(c => [c.id, c.name])))

const categoryItems = computed(() => [
  { label: 'Todas las categorías', value: 'todas' },
  ...categories.value.map(c => ({ label: c.name, value: c.slug })),
])
const categoryModel = computed({
  get: () => queryString('categoria') ?? 'todas',
  set: value => setQuery({ categoria: value === 'todas' ? undefined : value, pagina: undefined }),
})

const stockItems = [
  { label: 'Todo el stock', value: 'todo' },
  { label: 'Stock bajo', value: 'bajo' },
  { label: 'Agotados', value: 'agotado' },
]
const stockModel = computed({
  get: () => queryString('stock') ?? 'todo',
  set: value => setQuery({ stock: value === 'todo' ? undefined : value, pagina: undefined }),
})

const statusItems = [
  { label: 'Publicados y borradores', value: 'todos' },
  { label: 'Publicados', value: 'publicado' },
  { label: 'Borradores', value: 'borrador' },
]
const statusModel = computed({
  get: () => queryString('estado') ?? 'todos',
  set: value => setQuery({ estado: value === 'todos' ? undefined : value, pagina: undefined }),
})

const filters = computed<AdminProductFilters>(() => ({
  search: queryString('q'),
  categoryId: categories.value.find(c => c.slug === queryString('categoria'))?.id,
  stock: ({ bajo: 'low', agotado: 'out' } as const)[queryString('stock') as 'bajo' | 'agotado'],
  status: ({ publicado: 'published', borrador: 'draft' } as const)[queryString('estado') as 'publicado' | 'borrador'],
  page: page.value,
}))

const { data, status: loading, error, refresh } = await useAsyncData(
  'admin-products',
  () => listAdminProducts(client, filters.value),
  { watch: [filters] },
)

// People waiting with "Avísame cuando llegue" for the low products on this page
const { data: waiting } = await useAsyncData(
  'admin-products-waiting',
  () => countWaitingByProduct(client, (data.value?.products ?? []).filter(p => isLowStock(p.stock)).map(p => p.id)),
  { default: () => ({}) as Record<number, number>, watch: [data] },
)

const toggling = ref<number | null>(null)

async function togglePublished(row: AdminProductRow) {
  toggling.value = row.id
  try {
    await setProductPublished(client, row.id, !row.is_published)
    toast.add({ title: row.is_published ? 'Producto oculto' : 'Producto publicado', color: 'success', icon: 'i-lucide-check' })
    await refresh()
  }
  catch (e) {
    toast.add({ title: 'No se pudo actualizar', description: (e as Error).message, color: 'error' })
  }
  finally {
    toggling.value = null
  }
}

function stockBadge(stock: number) {
  if (stock === 0) return { label: 'Agotado', color: 'error' as const }
  if (isLowStock(stock)) return { label: `${stock} · bajo`, color: 'warning' as const }
  return { label: String(stock), color: 'neutral' as const }
}

const wideOnly = { class: { th: 'hidden lg:table-cell', td: 'hidden lg:table-cell' } }

const columns: TableColumn<AdminProductRow>[] = [
  { id: 'product', header: 'Producto' },
  { id: 'category', header: 'Categoría', meta: wideOnly, cell: ({ row }) => categoryName.value.get(row.original.category_id ?? 0) ?? '—' },
  { accessorKey: 'price_cents', header: () => h('span', { class: 'block text-right' }, 'Precio') },
  { accessorKey: 'stock', header: 'Stock' },
  { id: 'published', header: 'Publicado' },
]
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-3">
      <UInput
        v-model="search"
        icon="i-lucide-search"
        placeholder="Buscar por nombre"
        aria-label="Buscar productos"
        class="w-full sm:w-64"
      />
      <USelect
        v-model="categoryModel"
        :items="categoryItems"
        aria-label="Filtrar por categoría"
        class="w-full sm:w-48"
      />
      <USelect
        v-model="stockModel"
        :items="stockItems"
        aria-label="Filtrar por stock"
        class="w-full sm:w-40"
      />
      <USelect
        v-model="statusModel"
        :items="statusItems"
        aria-label="Filtrar por estado"
        class="w-full sm:w-56"
      />
      <div class="flex w-full items-center gap-3 sm:ml-auto sm:w-auto">
        <p
          class="text-sm text-muted"
          aria-live="polite"
        >
          {{ data?.total ?? 0 }} {{ data?.total === 1 ? 'producto' : 'productos' }}
        </p>
        <UButton
          to="/admin/productos/nuevo"
          label="Nuevo producto"
          icon="i-lucide-plus"
          class="ml-auto sm:ml-0"
        />
      </div>
    </div>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      title="No se pudieron cargar los productos"
      :description="error.message"
    />

    <UTable
      :data="data?.products ?? []"
      :columns="columns"
      :loading="loading === 'pending'"
      caption="Productos de la tienda"
      empty="No hay productos con estos filtros."
      class="rounded-lg border border-default"
    >
      <template #product-cell="{ row }">
        <NuxtLink
          :to="`/admin/productos/${row.original.id}`"
          class="group flex min-w-0 items-center gap-3"
        >
          <img
            v-if="row.original.images[0]"
            :src="mediaUrl(row.original.images[0])"
            alt=""
            class="size-10 shrink-0 rounded-md border border-default bg-elevated object-contain p-0.5"
            loading="lazy"
          >
          <span
            v-else
            class="flex size-10 shrink-0 items-center justify-center rounded-md border border-dashed border-default text-muted"
          >
            <UIcon
              name="i-lucide-image-off"
              class="size-4"
            />
          </span>
          <span class="min-w-0">
            <span class="block truncate font-medium text-highlighted group-hover:text-primary group-hover:underline">
              {{ row.original.name }}
            </span>
            <span class="block truncate text-xs text-muted">/{{ row.original.slug }}</span>
          </span>
        </NuxtLink>
      </template>
      <template #price_cents-cell="{ row }">
        <span class="block text-right tabular-nums">
          <span class="font-medium">{{ formatPEN(row.original.price_cents) }}</span>
          <span
            v-if="discountPercent(row.original.price_cents, row.original.compare_at_cents)"
            class="block text-xs text-success"
          >
            Oferta -{{ discountPercent(row.original.price_cents, row.original.compare_at_cents) }}%
          </span>
        </span>
      </template>
      <template #stock-cell="{ row }">
        <UBadge
          v-bind="stockBadge(row.original.stock)"
          variant="subtle"
          class="tabular-nums"
        />
        <span
          v-if="waiting[row.original.id]"
          class="mt-1 flex items-center gap-1 text-xs text-muted"
        >
          <UIcon
            name="i-lucide-bell-ring"
            class="size-3.5 shrink-0"
            aria-hidden="true"
          />
          {{ waitingLabel(waiting[row.original.id]!) }}
        </span>
      </template>
      <template #published-cell="{ row }">
        <USwitch
          :model-value="row.original.is_published"
          :disabled="isReadOnly"
          :loading="toggling === row.original.id"
          :aria-label="`Publicar ${row.original.name}`"
          @update:model-value="togglePublished(row.original)"
        />
      </template>
    </UTable>

    <div
      v-if="(data?.total ?? 0) > PRODUCTS_PAGE_SIZE"
      class="flex justify-end"
    >
      <UPagination
        :page="page"
        :total="data?.total ?? 0"
        :items-per-page="PRODUCTS_PAGE_SIZE"
        @update:page="p => setQuery({ pagina: p > 1 ? String(p) : undefined })"
      />
    </div>
  </div>
</template>
