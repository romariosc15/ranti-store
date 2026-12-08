<script setup lang="ts">
import { getMessage, setMessageStatus } from '~/services/inbox'
import { CONTACT_SUBJECTS } from '~~/shared/schemas/contact'
import type { MessageStatus } from '~~/shared/utils/inbox'

definePageMeta({ layout: 'admin', middleware: 'staff', title: 'Mensaje' })

const client = useSupabaseClient()
const route = useRoute()
const toast = useToast()
const { isReadOnly } = useStaff()

const id = Number(route.params.id)

const { data: message, error } = await useAsyncData(`admin-message-${id}`, () =>
  Number.isInteger(id) && id > 0 ? getMessage(client, id) : Promise.resolve(null),
)

if (!error.value && !message.value) {
  throw createError({ statusCode: 404, statusMessage: 'Mensaje no encontrado' })
}

useSeoMeta({ title: () => message.value ? `Mensaje de ${message.value.name}` : 'Mensaje' })

const subjectLabel = computed(() =>
  CONTACT_SUBJECTS.find(s => s.value === message.value?.subject)?.label ?? message.value?.subject ?? '')

const dateFmt = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Lima' })

const saving = ref(false)

async function changeStatus(status: MessageStatus, notify = true) {
  if (!message.value || message.value.status === status) return
  saving.value = true
  try {
    await setMessageStatus(client, message.value.id, status)
    message.value.status = status
    if (notify) toast.add({ title: `Marcado como ${MESSAGE_STATUS[status].label.toLowerCase()}`, color: 'success', icon: 'i-lucide-check' })
    await refreshNuxtData('admin-inbox-counts')
  }
  catch (e) {
    if (notify) toast.add({ title: 'No se pudo actualizar', description: (e as Error).message, color: 'error' })
  }
  finally {
    saving.value = false
  }
}

// Opening a new message marks it as read (the demo account only looks)
onMounted(() => {
  if (message.value?.status === 'nuevo' && !isReadOnly.value) changeStatus('leido', false)
})

/** Opens the admin's email app with the reply ready (recipient, subject and quoted message). */
const replyHref = computed(() => {
  const m = message.value
  if (!m) return ''
  const quoted = m.message.split('\n').map(line => `> ${line}`).join('\n')
  const body = `Hola ${m.name}:\n\n\n\nSaludos,\nEquipo de Ranti Store\n\n---\nEl ${dateFmt.format(new Date(m.created_at))} escribiste:\n${quoted}`
  const params = new URLSearchParams({ subject: `Re: ${subjectLabel.value} - Ranti Store`, body })
  // mailto expects %20 for spaces, not "+"
  return `mailto:${encodeURIComponent(m.email)}?${params.toString().replaceAll('+', '%20')}`
})

function onReply() {
  // The email is written in the admin's own mail app; we only record it
  if (!isReadOnly.value) changeStatus('respondido')
}
</script>

<template>
  <div
    v-if="message"
    class="space-y-6"
  >
    <UButton
      to="/admin/mensajes"
      icon="i-lucide-arrow-left"
      label="Todos los mensajes"
      color="neutral"
      variant="link"
      class="px-0"
    />

    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-3">
          <h2 class="text-2xl font-bold text-highlighted">
            {{ subjectLabel }}
          </h2>
          <UBadge
            :color="MESSAGE_STATUS[message.status].color"
            :icon="MESSAGE_STATUS[message.status].icon"
            :label="MESSAGE_STATUS[message.status].label"
            variant="subtle"
            size="lg"
          />
        </div>
        <p class="text-sm text-muted">
          Recibido el {{ dateFmt.format(new Date(message.created_at)) }}
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <UButton
          :href="replyHref"
          label="Responder por correo"
          icon="i-lucide-reply"
          @click="onReply"
        />
        <UButton
          v-if="message.status === 'respondido'"
          label="Marcar como no respondido"
          icon="i-lucide-undo-2"
          color="neutral"
          variant="outline"
          :disabled="isReadOnly"
          :loading="saving"
          @click="changeStatus('leido')"
        />
        <UButton
          v-else
          label="Marcar como respondido"
          icon="i-lucide-mail-check"
          color="neutral"
          variant="outline"
          :disabled="isReadOnly"
          :loading="saving"
          @click="changeStatus('respondido')"
        />
      </div>
    </div>

    <div class="grid gap-6 lg:grid-cols-3">
      <UCard class="lg:col-span-2">
        <template #header>
          <h3 class="font-semibold text-highlighted">
            Mensaje
          </h3>
        </template>
        <p class="whitespace-pre-line leading-relaxed">
          {{ message.message }}
        </p>
      </UCard>

      <UCard>
        <template #header>
          <h3 class="font-semibold text-highlighted">
            Remitente
          </h3>
        </template>
        <dl class="space-y-3 text-sm">
          <div>
            <dt class="text-muted">
              Nombre
            </dt>
            <dd class="font-medium text-highlighted">
              {{ message.name }}
            </dd>
          </div>
          <div>
            <dt class="text-muted">
              Correo
            </dt>
            <dd>
              <ULink
                :href="`mailto:${message.email}`"
                class="text-primary hover:underline"
              >
                {{ message.email }}
              </ULink>
            </dd>
          </div>
          <div v-if="message.phone">
            <dt class="text-muted">
              Celular
            </dt>
            <dd>
              <ULink
                :href="`https://wa.me/51${message.phone}`"
                target="_blank"
                class="text-primary hover:underline"
              >
                {{ message.phone }} (WhatsApp)
              </ULink>
            </dd>
          </div>
        </dl>
      </UCard>
    </div>
  </div>

  <UAlert
    v-else-if="error"
    color="error"
    variant="soft"
    title="No se pudo cargar el mensaje"
    :description="error.message"
  />
</template>
