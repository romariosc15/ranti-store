<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { FetchError } from 'ofetch'
import { stockAlertSchema } from '~~/shared/schemas/stock-alert'

const props = defineProps<{ productId: number, productName: string }>()

const state = reactive({ productId: props.productId, email: '', website: '' })
const sending = ref(false)
const done = ref(false)
const errorMessage = ref('')

async function onSubmit(_event: FormSubmitEvent<unknown>) {
  sending.value = true
  errorMessage.value = ''
  try {
    await $fetch('/api/avisame', { method: 'POST', body: state })
    done.value = true
  }
  catch (error) {
    errorMessage.value = (error instanceof FetchError && error.data?.message) || 'No pudimos guardar tu aviso. Inténtalo de nuevo.'
  }
  finally {
    sending.value = false
  }
}
</script>

<template>
  <section
    class="space-y-3 rounded-xl border border-default bg-surface p-4"
    aria-labelledby="avisame-titulo"
  >
    <div class="flex items-start gap-3">
      <UIcon
        name="i-lucide-bell-ring"
        class="mt-0.5 size-5 shrink-0 text-primary"
        aria-hidden="true"
      />
      <div>
        <h2
          id="avisame-titulo"
          class="font-semibold text-highlighted"
        >
          Avísame cuando llegue
        </h2>
        <p class="text-sm text-muted">
          Te enviaremos un solo correo cuando vuelva a haber stock.
        </p>
      </div>
    </div>

    <UAlert
      v-if="done"
      icon="i-lucide-mail-check"
      color="success"
      variant="soft"
      title="¡Listo! Te avisaremos"
      :description="`Te escribiremos a ${state.email} cuando ${productName} vuelva a estar disponible.`"
      role="status"
    />

    <UForm
      v-else
      :schema="stockAlertSchema"
      :state="state"
      class="flex flex-col gap-2 sm:flex-row sm:items-start"
      @submit="onSubmit"
    >
      <UFormField
        name="email"
        label="Correo"
        :ui="{ label: 'sr-only' }"
        class="flex-1"
      >
        <UInput
          v-model="state.email"
          type="email"
          autocomplete="email"
          placeholder="tucorreo@ejemplo.com"
          class="w-full"
        />
      </UFormField>

      <!-- Honeypot field for bots -->
      <div
        class="hidden"
        aria-hidden="true"
      >
        <label for="avisame-website">No llenar</label>
        <input
          id="avisame-website"
          v-model="state.website"
          name="website"
          tabindex="-1"
          autocomplete="off"
        >
      </div>

      <UButton
        type="submit"
        label="Avísame"
        icon="i-lucide-bell"
        :loading="sending"
      />
    </UForm>

    <p
      v-if="errorMessage"
      class="text-sm text-error"
      role="alert"
    >
      {{ errorMessage }}
    </p>
  </section>
</template>
