<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { INBOX_PAGE_SIZE, listMessages, type MessageRow } from '~/services/inbox'
import { CONTACT_SUBJECTS } from '~~/shared/schemas/contact'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Mensajes' })
useSeoMeta({ title: 'Mensajes' })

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

const status = computed(() => {
  const value = queryString('estado')
  return MESSAGE_STATUSES.find(s => s === value)
})
const statusItems = [
  { label: 'Todos los estados', value: 'todos' },
  ...MESSAGE_STATUSES.map(s => ({ label: MESSAGE_STATUS[s].label, value: s })),
]
const statusModel = computed({
  get: () => status.value ?? 'todos',
  set: value => setQuery({ estado: value === 'todos' ? undefined : value, pagina: undefined }),
})

const subjectLabel = (value: string) => CONTACT_SUBJECTS.find(s => s.value === value)?.label ?? value
const subjectItems = [
  { label: 'Todos los asuntos', value: 'todos' },
  ...CONTACT_SUBJECTS.map(s => ({ label: s.label, value: s.value })),
]
const subjectModel = computed({
  get: () => queryString('asunto') ?? 'todos',
  set: value => setQuery({ asunto: value === 'todos' ? undefined : value, pagina: undefined }),
})

const { data, status: loading, error } = await useAsyncData(
  'admin-messages',
  () => listMessages(client, {
    status: status.value,
    subject: CONTACT_SUBJECTS.find(s => s.value === queryString('asunto'))?.value,
    search: queryString('q'),
    page: page.value,
  }),
  { watch: [() => route.query] },
)

const dateFmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima' })
const wideOnly = { class: { th: 'hidden lg:table-cell', td: 'hidden lg:table-cell' } }

const columns: TableColumn<MessageRow>[] = [
  { id: 'sender', header: 'Remitente' },
  { id: 'subject', header: 'Asunto', meta: wideOnly, cell: ({ row }) => subjectLabel(row.original.subject) },
  { id: 'message', header: 'Mensaje', meta: wideOnly },
  { accessorKey: 'created_at', header: 'Fecha', cell: ({ row }) => dateFmt.format(new Date(row.original.created_at)) },
  { accessorKey: 'status', header: 'Estado' },
]
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-3">
      <UInput
        v-model="search"
        icon="i-lucide-search"
        placeholder="Buscar por nombre, correo o texto"
        aria-label="Buscar mensajes"
        class="w-full sm:w-72"
      />
      <USelect
        v-model="subjectModel"
        :items="subjectItems"
        aria-label="Filtrar por asunto"
        class="w-full sm:w-56"
      />
      <USelect
        v-model="statusModel"
        :items="statusItems"
        aria-label="Filtrar por estado"
        class="w-full sm:w-44"
      />
      <p
        class="text-sm text-muted sm:ml-auto"
        aria-live="polite"
      >
        {{ data?.total ?? 0 }} {{ data?.total === 1 ? 'mensaje' : 'mensajes' }}
      </p>
    </div>

    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      title="No se pudieron cargar los mensajes"
      :description="error.message"
    />

    <UTable
      :data="data?.messages ?? []"
      :columns="columns"
      :loading="loading === 'pending'"
      caption="Mensajes del formulario de contacto"
      empty="No hay mensajes con estos filtros."
      class="rounded-lg border border-default"
    >
      <template #sender-cell="{ row }">
        <NuxtLink
          :to="`/admin/mensajes/${row.original.id}`"
          class="group block min-w-0"
        >
          <span
            class="block truncate group-hover:text-primary group-hover:underline"
            :class="row.original.status === 'nuevo' ? 'font-semibold text-highlighted' : 'font-medium'"
          >
            {{ row.original.name }}
          </span>
          <span class="block truncate text-xs text-muted">{{ row.original.email }}</span>
        </NuxtLink>
      </template>
      <template #message-cell="{ row }">
        <span class="line-clamp-2 max-w-md whitespace-normal text-sm text-muted">{{ row.original.message }}</span>
      </template>
      <template #status-cell="{ row }">
        <UBadge
          :color="MESSAGE_STATUS[row.original.status].color"
          :icon="MESSAGE_STATUS[row.original.status].icon"
          :label="MESSAGE_STATUS[row.original.status].label"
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
