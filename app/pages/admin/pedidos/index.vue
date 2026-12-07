<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { listOrders, ORDERS_PAGE_SIZE, type OrderRow } from '~/services/orders'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Pedidos' })
useSeoMeta({ title: 'Pedidos' })

const client = useSupabaseClient()
const route = useRoute()
const router = useRouter()

// Filters live in the URL, so a filtered list can be shared or reloaded
const status = computed(() => {
  const value = route.query.estado
  return typeof value === 'string' && value in ORDER_STATUS ? value as OrderStatus : undefined
})
const page = computed(() => Math.max(1, Number(route.query.pagina) || 1))
const search = ref(typeof route.query.q === 'string' ? route.query.q : '')

function setQuery(patch: Record<string, string | undefined>) {
  const query = Object.fromEntries(
    Object.entries({ ...route.query, ...patch }).filter(([, value]) => Boolean(value)),
  )
  router.replace({ query })
}

const statusItems = [
  { label: 'Todos los estados', value: 'todos' },
  ...ORDER_STATUSES.map(s => ({ label: ORDER_STATUS[s].label, value: s })),
]
const statusModel = computed({
  get: () => status.value ?? 'todos',
  set: value => setQuery({ estado: value === 'todos' ? undefined : value, pagina: undefined }),
})

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(search, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => setQuery({ q: value.trim() || undefined, pagina: undefined }), 300)
})

const { data, status: loading, error } = await useAsyncData(
  'admin-orders',
  () => listOrders(client, {
    status: status.value,
    search: typeof route.query.q === 'string' ? route.query.q : undefined,
    page: page.value,
  }),
  { watch: [() => route.query] },
)

const dateFmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima' })

function department(row: OrderRow): string {
  const address = row.shipping_address as { departamento?: string } | null
  return address?.departamento ?? '—'
}

// Secondary columns are hidden on narrow screens so the status stays visible
const wideOnly = { class: { th: 'hidden xl:table-cell', td: 'hidden xl:table-cell' } }

const columns: TableColumn<OrderRow>[] = [
  { accessorKey: 'number', header: 'Pedido' },
  { accessorKey: 'created_at', header: 'Fecha', meta: wideOnly, cell: ({ row }) => dateFmt.format(new Date(row.original.created_at)) },
  { id: 'customer', header: 'Cliente' },
  { id: 'department', header: 'Destino', meta: wideOnly, cell: ({ row }) => department(row.original) },
  { accessorKey: 'total_cents', header: () => h('span', { class: 'block text-right' }, 'Total') },
  { accessorKey: 'status', header: 'Estado' },
]
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-3">
      <UInput
        v-model="search"
        icon="i-lucide-search"
        placeholder="Buscar por número, cliente o correo"
        aria-label="Buscar pedidos"
        class="w-full sm:w-80"
      />
      <USelect
        v-model="statusModel"
        :items="statusItems"
        aria-label="Filtrar por estado"
        class="w-full sm:w-56"
      />
      <p
        class="text-sm text-muted sm:ml-auto"
        aria-live="polite"
      >
        {{ data?.total ?? 0 }} {{ data?.total === 1 ? 'pedido' : 'pedidos' }}
      </p>
    </div>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      title="No se pudieron cargar los pedidos"
      :description="error.message"
    />

    <UTable
      :data="data?.orders ?? []"
      :columns="columns"
      :loading="loading === 'pending'"
      caption="Pedidos de la tienda"
      empty="No hay pedidos con estos filtros."
      class="rounded-lg border border-default"
    >
      <template #number-cell="{ row }">
        <NuxtLink
          :to="`/admin/pedidos/${row.original.number}`"
          class="font-medium text-primary hover:underline"
        >
          {{ formatOrderNumber(row.original.number) }}
        </NuxtLink>
      </template>
      <template #customer-cell="{ row }">
        <div class="min-w-0">
          <p class="truncate font-medium text-highlighted">
            {{ row.original.customer_name ?? 'Sin nombre' }}
          </p>
          <p class="truncate text-xs text-muted">
            {{ row.original.email }}
          </p>
        </div>
      </template>
      <template #total_cents-cell="{ row }">
        <span class="block text-right font-medium tabular-nums">{{ formatPEN(row.original.total_cents) }}</span>
      </template>
      <template #status-cell="{ row }">
        <UBadge
          :color="ORDER_STATUS[row.original.status].color"
          :icon="ORDER_STATUS[row.original.status].icon"
          :label="ORDER_STATUS[row.original.status].label"
          variant="subtle"
        />
      </template>
    </UTable>

    <div
      v-if="(data?.total ?? 0) > ORDERS_PAGE_SIZE"
      class="flex justify-end"
    >
      <UPagination
        :page="page"
        :total="data?.total ?? 0"
        :items-per-page="ORDERS_PAGE_SIZE"
        @update:page="p => setQuery({ pagina: p > 1 ? String(p) : undefined })"
      />
    </div>
  </div>
</template>
