<script setup lang="ts">
import { CONTACT_SUBJECTS } from '~~/shared/schemas/contact'
import type { Tables } from '~~/shared/types/database'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Mensajes de contacto' })
useSeoMeta({ title: 'Mensajes' })

type Message = Tables<'contact_messages'>
type Status = Message['status']

const client = useSupabaseClient()
const { isReadOnly } = useStaff()
const toast = useToast()

const { data: messages, refresh } = await useAsyncData('admin-messages', async () => {
  const { data, error } = await client.from('contact_messages').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data
})

const selected = ref<Message | null>(null)
const subjectLabel = (s: string) => CONTACT_SUBJECTS.find(x => x.value === s)?.label ?? s
const statusMeta: Record<Status, { label: string, color: 'error' | 'warning' | 'success' }> = {
  nuevo: { label: 'Nuevo', color: 'error' },
  leido: { label: 'Leído', color: 'warning' },
  respondido: { label: 'Respondido', color: 'success' },
}
const dateFmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Lima' })
const pending = computed(() => messages.value?.filter(m => m.status === 'nuevo').length ?? 0)

async function setStatus(message: Message, status: Status) {
  const { error } = await client.from('contact_messages').update({ status }).eq('id', message.id)
  if (error) {
    toast.add({ title: 'No se pudo actualizar', description: error.message, color: 'error' })
    return
  }
  message.status = status
  toast.add({ title: `Marcado como ${statusMeta[status].label.toLowerCase()}`, color: 'success' })
  await refresh()
}

async function open(message: Message) {
  selected.value = message
  if (message.status === 'nuevo' && !isReadOnly.value) await setStatus(message, 'leido')
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-muted">
        Consultas enviadas desde la página de contacto.
      </p>
      <UBadge
        v-if="pending"
        color="error"
        variant="soft"
        :label="`${pending} sin leer`"
      />
    </div>

    <p
      v-if="!messages?.length"
      class="text-muted"
    >
      Aún no hay mensajes.
    </p>

    <ul
      v-else
      class="divide-y divide-default rounded-xl border border-default bg-card"
    >
      <li
        v-for="m in messages"
        :key="m.id"
      >
        <button
          type="button"
          class="w-full text-left p-4 hover:bg-elevated flex flex-wrap items-center gap-3"
          @click="open(m)"
        >
          <UBadge
            :color="statusMeta[m.status].color"
            variant="soft"
            :label="statusMeta[m.status].label"
          />
          <span class="font-semibold">{{ m.name }}</span>
          <span class="text-sm text-muted">{{ subjectLabel(m.subject) }}</span>
          <span class="ml-auto text-sm text-muted">{{ dateFmt.format(new Date(m.created_at)) }}</span>
          <span class="basis-full text-sm text-muted line-clamp-1">{{ m.message }}</span>
        </button>
      </li>
    </ul>

    <USlideover
      :open="!!selected"
      :title="selected ? `Mensaje de ${selected.name}` : ''"
      @update:open="v => !v && (selected = null)"
    >
      <template #body>
        <div
          v-if="selected"
          class="space-y-4 text-sm"
        >
          <dl class="grid grid-cols-[100px_1fr] gap-2">
            <dt class="text-muted">
              Correo
            </dt>
            <dd>
              <a
                :href="`mailto:${selected.email}`"
                class="text-primary hover:underline"
              >{{ selected.email }}</a>
            </dd>
            <dt class="text-muted">
              Celular
            </dt>
            <dd>{{ selected.phone || '—' }}</dd>
            <dt class="text-muted">
              Asunto
            </dt>
            <dd>{{ subjectLabel(selected.subject) }}</dd>
            <dt class="text-muted">
              Fecha
            </dt>
            <dd>{{ dateFmt.format(new Date(selected.created_at)) }}</dd>
          </dl>
          <p class="whitespace-pre-line rounded-lg bg-surface p-4">
            {{ selected.message }}
          </p>
          <div class="flex flex-wrap gap-2">
            <UButton
              :to="`mailto:${selected.email}?subject=${encodeURIComponent('Respuesta de Ranti Store')}`"
              icon="i-lucide-reply"
              label="Responder por correo"
            />
            <UButton
              variant="soft"
              color="success"
              icon="i-lucide-check"
              label="Marcar como respondido"
              :disabled="isReadOnly || selected.status === 'respondido'"
              @click="setStatus(selected, 'respondido')"
            />
          </div>
        </div>
      </template>
    </USlideover>
  </div>
</template>
