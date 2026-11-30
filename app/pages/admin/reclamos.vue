<script setup lang="ts">
import { COMPLAINT_RESPONSE_DAYS } from '~~/shared/schemas/complaint'
import type { Tables } from '~~/shared/types/database'

definePageMeta({ layout: 'admin', middleware: 'staff' })
useSeoMeta({ title: 'Libro de Reclamaciones' })

type Complaint = Tables<'complaints'>
type Status = Complaint['status']

const client = useSupabaseClient()
const { isReadOnly } = useStaff()
const toast = useToast()

const { data: complaints, refresh } = await useAsyncData('admin-complaints', async () => {
  const { data, error } = await client.from('complaints').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
})

const statusMeta: Record<Status, { label: string, color: 'error' | 'warning' | 'success' }> = {
  recibido: { label: 'Recibido', color: 'error' },
  en_revision: { label: 'En revisión', color: 'warning' },
  respondido: { label: 'Respondido', color: 'success' },
}
const dateFmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: 'America/Lima' })

/** Fecha límite aproximada: 15 días hábiles (lunes a viernes) desde el registro. */
function deadline(createdAt: string): Date {
  const d = new Date(createdAt)
  let added = 0
  while (added < COMPLAINT_RESPONSE_DAYS) {
    d.setDate(d.getDate() + 1)
    const day = d.getDay()
    if (day !== 0 && day !== 6) added++
  }
  return d
}
const isOverdue = (c: Complaint) => c.status !== 'respondido' && deadline(c.created_at) < new Date()

const selected = ref<Complaint | null>(null)
const response = ref('')
const saving = ref(false)

function open(c: Complaint) {
  selected.value = c
  response.value = c.provider_response ?? ''
}

async function save(status: Status) {
  if (!selected.value) return
  saving.value = true
  const { error } = await client
    .from('complaints')
    .update({
      status,
      provider_response: response.value || null,
      responded_at: status === 'respondido' ? new Date().toISOString() : null,
    })
    .eq('id', selected.value.id)
  saving.value = false
  if (error) {
    toast.add({ title: 'No se pudo guardar', description: error.message, color: 'error' })
    return
  }
  toast.add({ title: 'Reclamo actualizado', color: 'success' })
  selected.value = null
  await refresh()
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-2xl font-bold">
        Libro de Reclamaciones
      </h1>
      <p class="text-sm text-muted">
        Plazo legal de respuesta: {{ COMPLAINT_RESPONSE_DAYS }} días hábiles.
      </p>
    </div>

    <p
      v-if="!complaints?.length"
      class="text-muted"
    >
      No hay reclamos registrados.
    </p>

    <div
      v-else
      class="overflow-x-auto rounded-xl border border-default bg-card"
    >
      <table class="w-full text-sm">
        <caption class="sr-only">
          Reclamos y quejas registrados
        </caption>
        <thead class="bg-surface text-left">
          <tr>
            <th
              scope="col"
              class="p-3"
            >
              N.°
            </th>
            <th
              scope="col"
              class="p-3"
            >
              Consumidor
            </th>
            <th
              scope="col"
              class="p-3"
            >
              Tipo
            </th>
            <th
              scope="col"
              class="p-3"
            >
              Registrado
            </th>
            <th
              scope="col"
              class="p-3"
            >
              Vence
            </th>
            <th
              scope="col"
              class="p-3"
            >
              Estado
            </th>
            <th
              scope="col"
              class="p-3"
            >
              <span class="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-default">
          <tr
            v-for="c in complaints"
            :key="c.id"
          >
            <td class="p-3 font-mono font-semibold">
              {{ c.code }}
            </td>
            <td class="p-3">
              {{ c.consumer_name }}
            </td>
            <td class="p-3 capitalize">
              {{ c.claim_type }}
            </td>
            <td class="p-3">
              {{ dateFmt.format(new Date(c.created_at)) }}
            </td>
            <td
              class="p-3"
              :class="isOverdue(c) && 'font-semibold text-error'"
            >
              {{ dateFmt.format(deadline(c.created_at)) }}
              <span v-if="isOverdue(c)">(vencido)</span>
            </td>
            <td class="p-3">
              <UBadge
                :color="statusMeta[c.status].color"
                variant="soft"
                :label="statusMeta[c.status].label"
              />
            </td>
            <td class="p-3 text-right">
              <UButton
                size="sm"
                variant="soft"
                label="Ver"
                :aria-label="`Ver reclamo ${c.code}`"
                @click="open(c)"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <USlideover
      :open="!!selected"
      :title="selected ? `Reclamo ${selected.code}` : ''"
      :ui="{ content: 'max-w-xl' }"
      @update:open="v => !v && (selected = null)"
    >
      <template #body>
        <div
          v-if="selected"
          class="space-y-5 text-sm"
        >
          <dl class="grid grid-cols-[130px_1fr] gap-2">
            <dt class="text-muted">
              Consumidor
            </dt>
            <dd>{{ selected.consumer_name }}</dd>
            <dt class="text-muted">
              Documento
            </dt>
            <dd>{{ selected.document_type }} {{ selected.document_number }}</dd>
            <dt class="text-muted">
              Correo
            </dt>
            <dd>{{ selected.email }}</dd>
            <dt class="text-muted">
              Domicilio
            </dt>
            <dd>{{ selected.address }}</dd>
            <template v-if="selected.guardian_name">
              <dt class="text-muted">
                Apoderado
              </dt>
              <dd>{{ selected.guardian_name }}</dd>
            </template>
            <dt class="text-muted">
              Bien contratado
            </dt>
            <dd>{{ selected.item_type }}: {{ selected.item_description }}</dd>
            <template v-if="selected.order_reference">
              <dt class="text-muted">
                Pedido
              </dt>
              <dd>{{ selected.order_reference }}</dd>
            </template>
            <template v-if="selected.claimed_amount_cents != null">
              <dt class="text-muted">
                Monto
              </dt>
              <dd>{{ formatPEN(selected.claimed_amount_cents) }}</dd>
            </template>
          </dl>
          <div>
            <h3 class="font-semibold mb-1 capitalize">
              Detalle del {{ selected.claim_type }}
            </h3>
            <p class="whitespace-pre-line rounded-lg bg-surface p-3">
              {{ selected.detail }}
            </p>
          </div>
          <div>
            <h3 class="font-semibold mb-1">
              Pedido del consumidor
            </h3>
            <p class="whitespace-pre-line rounded-lg bg-surface p-3">
              {{ selected.consumer_request }}
            </p>
          </div>
          <UFormField
            label="Respuesta y acciones adoptadas"
            name="response"
          >
            <UTextarea
              v-model="response"
              :rows="5"
              :disabled="isReadOnly"
              class="w-full"
            />
          </UFormField>
          <div class="flex flex-wrap gap-2">
            <UButton
              variant="soft"
              color="warning"
              label="Marcar en revisión"
              :loading="saving"
              :disabled="isReadOnly"
              @click="save('en_revision')"
            />
            <UButton
              color="success"
              icon="i-lucide-check"
              label="Guardar como respondido"
              :loading="saving"
              :disabled="isReadOnly || !response.trim()"
              @click="save('respondido')"
            />
          </div>
        </div>
      </template>
    </USlideover>
  </div>
</template>
