<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { INBOX_PAGE_SIZE, listComplaints, type ComplaintFilters, type ComplaintRow } from '~/services/inbox'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Reclamos' })
useSeoMeta({ title: 'Reclamos' })

const client = useSupabaseClient()
const route = useRoute()
const router = useRouter()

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

const statusItems = [
  { label: 'Todos los estados', value: 'todos' },
  { label: 'Pendientes vencidos', value: 'vencidos' },
  ...COMPLAINT_STATUSES.map(s => ({ label: COMPLAINT_STATUS[s].label, value: s })),
]
const status = computed<ComplaintFilters['status']>(() => {
  const value = queryString('estado')
  if (value === 'vencidos') return 'vencidos'
  return COMPLAINT_STATUSES.find(s => s === value)
})
const statusModel = computed({
  get: () => status.value ?? 'todos',
  set: value => setQuery({ estado: value === 'todos' ? undefined : value, pagina: undefined }),
})

const typeItems = [
  { label: 'Reclamos y quejas', value: 'todos' },
  { label: 'Solo reclamos', value: 'reclamo' },
  { label: 'Solo quejas', value: 'queja' },
]
const claimType = computed(() => {
  const value = queryString('tipo')
  return value === 'reclamo' || value === 'queja' ? value : undefined
})
const typeModel = computed({
  get: () => claimType.value ?? 'todos',
  set: value => setQuery({ tipo: value === 'todos' ? undefined : value, pagina: undefined }),
})

const { data, status: loading, error } = await useAsyncData(
  'admin-complaints',
  () => listComplaints(client, {
    status: status.value,
    claimType: claimType.value,
    search: queryString('q'),
    page: page.value,
  }),
  { watch: [() => route.query] },
)

const dateFmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: 'America/Lima' })
const wideOnly = { class: { th: 'hidden lg:table-cell', td: 'hidden lg:table-cell' } }

function deadlineColor(row: ComplaintRow) {
  const state = deadlineState(row.created_at, row.status)
  if (state.kind === 'answered') return 'success' as const
  if (state.kind === 'overdue') return 'error' as const
  return state.urgent ? 'warning' as const : 'neutral' as const
}

const columns: TableColumn<ComplaintRow>[] = [
  { accessorKey: 'code', header: 'Código' },
  { id: 'consumer', header: 'Consumidor' },
  { accessorKey: 'claim_type', header: 'Tipo', meta: wideOnly, cell: ({ row }) => CLAIM_TYPE_LABEL[row.original.claim_type] },
  { accessorKey: 'created_at', header: 'Fecha', meta: wideOnly, cell: ({ row }) => dateFmt.format(new Date(row.original.created_at)) },
  { id: 'deadline', header: 'Plazo' },
  { accessorKey: 'status', header: 'Estado' },
]
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-3">
      <UInput
        v-model="search"
        icon="i-lucide-search"
        placeholder="Código, nombre, correo o documento"
        aria-label="Buscar reclamos"
        class="w-full sm:w-72"
      />
      <USelect
        v-model="statusModel"
        :items="statusItems"
        aria-label="Filtrar por estado"
        class="w-full sm:w-52"
      />
      <USelect
        v-model="typeModel"
        :items="typeItems"
        aria-label="Filtrar por tipo"
        class="w-full sm:w-44"
      />
      <p
        class="text-sm text-muted sm:ml-auto"
        aria-live="polite"
      >
        {{ data?.total ?? 0 }} {{ data?.total === 1 ? 'registro' : 'registros' }}
      </p>
    </div>

    <p class="text-sm text-muted">
      La ley da {{ COMPLAINT_RESPONSE_DAYS }} días hábiles (de lunes a viernes) para responder cada reclamo o queja.
    </p>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      title="No se pudieron cargar los reclamos"
      :description="error.message"
    />

    <UTable
      :data="data?.complaints ?? []"
      :columns="columns"
      :loading="loading === 'pending'"
      caption="Libro de Reclamaciones"
      empty="No hay registros con estos filtros."
      class="rounded-lg border border-default"
    >
      <template #code-cell="{ row }">
        <NuxtLink
          :to="`/admin/reclamos/${row.original.code}`"
          class="font-medium text-primary hover:underline"
        >
          {{ row.original.code }}
        </NuxtLink>
      </template>
      <template #consumer-cell="{ row }">
        <div class="min-w-0">
          <p class="truncate font-medium text-highlighted">
            {{ row.original.consumer_name }}
          </p>
          <p class="truncate text-xs text-muted">
            {{ row.original.email }}
          </p>
        </div>
      </template>
      <template #deadline-cell="{ row }">
        <UBadge
          :color="deadlineColor(row.original)"
          :label="deadlineLabel(deadlineState(row.original.created_at, row.original.status))"
          variant="soft"
        />
      </template>
      <template #status-cell="{ row }">
        <UBadge
          :color="COMPLAINT_STATUS[row.original.status].color"
          :icon="COMPLAINT_STATUS[row.original.status].icon"
          :label="COMPLAINT_STATUS[row.original.status].label"
          variant="subtle"
        />
      </template>
    </UTable>

    <div
      v-if="(data?.total ?? 0) > INBOX_PAGE_SIZE"
      class="flex justify-end"
    >
      <UPagination
        :page="page"
        :total="data?.total ?? 0"
        :items-per-page="INBOX_PAGE_SIZE"
        @update:page="p => setQuery({ pagina: p > 1 ? String(p) : undefined })"
      />
    </div>
  </div>
</template>
