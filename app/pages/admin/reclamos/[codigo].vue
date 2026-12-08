<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { z } from 'zod'
import { getComplaintByCode, markComplaintInReview, respondComplaint } from '~/services/inbox'
import { complaintResponseSchema } from '~~/shared/schemas/complaint'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Hoja de reclamación' })

const client = useSupabaseClient()
const route = useRoute()
const toast = useToast()
const { isReadOnly } = useStaff()

const code = String(route.params.codigo).toUpperCase()

const { data: complaint, refresh, error } = await useAsyncData(`admin-complaint-${code}`, () =>
  /^LR-\d{6}$/.test(code) ? getComplaintByCode(client, code) : Promise.resolve(null),
)

if (!error.value && !complaint.value) {
  throw createError({ statusCode: 404, statusMessage: 'Reclamo no encontrado' })
}

useSeoMeta({ title: () => `Reclamo ${code}` })

const dateFmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Lima' })
const dayFmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'America/Lima' })

const deadline = computed(() => complaint.value ? complaintDeadline(complaint.value.created_at) : null)
const state = computed(() => complaint.value ? deadlineState(complaint.value.created_at, complaint.value.status) : null)
const stateColor = computed(() => {
  if (!state.value || state.value.kind === 'answered') return 'success' as const
  if (state.value.kind === 'overdue') return 'error' as const
  return state.value.urgent ? 'warning' as const : 'info' as const
})

// --- In review --------------------------------------------------------------
const reviewing = ref(false)

async function startReview() {
  if (!complaint.value) return
  reviewing.value = true
  try {
    await markComplaintInReview(client, complaint.value.id)
    toast.add({ title: 'Marcado en revisión', color: 'success', icon: 'i-lucide-check' })
    await refresh()
  }
  catch (e) {
    toast.add({ title: 'No se pudo actualizar', description: (e as Error).message, color: 'error' })
  }
  finally {
    reviewing.value = false
  }
}

// --- Answer -----------------------------------------------------------------
type ResponseData = z.output<typeof complaintResponseSchema>
const form = reactive({ response: '' })
const confirming = ref(false)
const sending = ref(false)
let pending: string | null = null

function onSubmit(event: FormSubmitEvent<ResponseData>) {
  // Sent by email and cannot be changed afterwards: confirm first
  pending = event.data.response
  confirming.value = true
}

async function send() {
  if (!pending) return
  sending.value = true
  try {
    const { emailed } = await respondComplaint(code, pending)
    confirming.value = false
    toast.add(emailed
      ? { title: 'Respuesta enviada', description: `Se envió por correo a ${complaint.value?.email}.`, color: 'success', icon: 'i-lucide-mail-check' }
      : { title: 'Respuesta guardada', description: 'No se pudo enviar el correo: reenvíala manualmente al consumidor.', color: 'warning', icon: 'i-lucide-mail-warning', duration: 0 })
    await Promise.all([refresh(), refreshNuxtData('admin-inbox-counts')])
  }
  catch (e) {
    const message = (e as { data?: { message?: string } }).data?.message ?? (e as Error).message
    toast.add({ title: 'No se pudo enviar la respuesta', description: message, color: 'error' })
  }
  finally {
    sending.value = false
  }
}

const sheet = computed(() => {
  const c = complaint.value
  if (!c) return []
  return [
    {
      title: '1. Consumidor',
      rows: [
        ['Nombre', c.consumer_name],
        ['Documento', `${c.document_type} ${c.document_number}`],
        ['Domicilio', c.address],
        ['Celular', c.phone],
        ['Correo', c.email],
        ['Padre, madre o apoderado', c.guardian_name],
      ],
    },
    {
      title: '2. Bien contratado',
      rows: [
        ['Tipo', c.item_type === 'producto' ? 'Producto' : 'Servicio'],
        ['Descripción', c.item_description],
        ['Pedido', c.order_reference],
        ['Monto reclamado', c.claimed_amount_cents != null ? formatPEN(c.claimed_amount_cents) : null],
      ],
    },
    {
      title: `3. Detalle del ${c.claim_type}`,
      rows: [
        ['Detalle', c.detail],
        ['Pedido del consumidor', c.consumer_request],
      ],
    },
  ].map(section => ({ ...section, rows: section.rows.filter(([, value]) => value) as [string, string][] }))
})
</script>

<template>
  <div
    v-if="complaint"
    class="space-y-6"
  >
    <UButton
      to="/admin/reclamos"
      icon="i-lucide-arrow-left"
      label="Libro de Reclamaciones"
      color="neutral"
      variant="link"
      class="px-0"
    />

    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-3">
          <h2 class="text-2xl font-bold text-highlighted">
            {{ CLAIM_TYPE_LABEL[complaint.claim_type] }} {{ complaint.code }}
          </h2>
          <UBadge
            :color="COMPLAINT_STATUS[complaint.status].color"
            :icon="COMPLAINT_STATUS[complaint.status].icon"
            :label="COMPLAINT_STATUS[complaint.status].label"
            variant="subtle"
            size="lg"
          />
        </div>
        <p class="text-sm text-muted">
          Registrado el {{ dateFmt.format(new Date(complaint.created_at)) }}
        </p>
      </div>
      <UButton
        v-if="complaint.status === 'recibido'"
        label="Marcar en revisión"
        icon="i-lucide-search"
        color="neutral"
        variant="outline"
        :disabled="isReadOnly"
        :loading="reviewing"
        @click="startReview"
      />
    </div>

    <UAlert
      v-if="state && deadline"
      :color="stateColor"
      variant="soft"
      :icon="state.kind === 'answered' ? 'i-lucide-check' : 'i-lucide-calendar-clock'"
      :title="state.kind === 'answered'
        ? `Respondido el ${dateFmt.format(new Date(complaint.responded_at ?? complaint.created_at))}`
        : deadlineLabel(state)"
      :description="state.kind === 'answered'
        ? `La respuesta se envió a ${complaint.email}.`
        : `Fecha límite aproximada: ${dayFmt.format(deadline)} (${COMPLAINT_RESPONSE_DAYS} días hábiles de lunes a viernes; los feriados no se descuentan).`"
    />

    <div class="grid gap-6 lg:grid-cols-3">
      <div class="space-y-6 lg:col-span-2">
        <UCard
          v-for="section in sheet"
          :key="section.title"
        >
          <template #header>
            <h3 class="font-semibold text-highlighted">
              {{ section.title }}
            </h3>
          </template>
          <dl class="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[180px_1fr]">
            <template
              v-for="[label, value] in section.rows"
              :key="label"
            >
              <dt class="text-muted">
                {{ label }}
              </dt>
              <dd class="whitespace-pre-line text-highlighted">
                {{ value }}
              </dd>
            </template>
          </dl>
        </UCard>
      </div>

      <UCard class="h-fit lg:sticky lg:top-4">
        <template #header>
          <h3 class="font-semibold text-highlighted">
            4. Respuesta del proveedor
          </h3>
        </template>

        <p
          v-if="complaint.status === 'respondido'"
          class="whitespace-pre-line text-sm leading-relaxed"
        >
          {{ complaint.provider_response }}
        </p>

        <UForm
          v-else
          :schema="complaintResponseSchema"
          :state="form"
          :disabled="isReadOnly"
          class="space-y-4"
          @submit="onSubmit"
        >
          <UFormField
            name="response"
            label="Respuesta al consumidor"
            help="Se enviará por correo con la copia de la hoja. Después no se puede modificar."
          >
            <UTextarea
              v-model="form.response"
              :rows="8"
              autoresize
              placeholder="Explica qué se revisó y qué solución se ofrece."
              class="w-full"
            />
          </UFormField>
          <UButton
            type="submit"
            label="Enviar respuesta"
            icon="i-lucide-send"
            block
            :disabled="isReadOnly"
          />
          <p
            v-if="isReadOnly"
            class="text-xs text-muted"
          >
            La cuenta demo no puede responder reclamos.
          </p>
        </UForm>
      </UCard>
    </div>

    <UModal
      v-model:open="confirming"
      :title="`Enviar respuesta del ${complaint.code}`"
      :description="`Se enviará a ${complaint.email} y quedará registrada como la respuesta oficial. No se puede modificar después.`"
    >
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            label="Volver"
            color="neutral"
            variant="outline"
            @click="confirming = false"
          />
          <UButton
            label="Enviar respuesta"
            icon="i-lucide-send"
            :loading="sending"
            @click="send"
          />
        </div>
      </template>
    </UModal>
  </div>

  <UAlert
    v-else-if="error"
    color="error"
    variant="soft"
    title="No se pudo cargar el reclamo"
    :description="error.message"
  />
</template>
