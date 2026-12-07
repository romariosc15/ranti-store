<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { z } from 'zod'
import { newPasswordSchema } from '~~/shared/schemas/password'

useSeoMeta({ title: 'Nueva contraseña', robots: 'noindex' })

const supabase = useSupabaseClient()
const user = useSupabaseUser()
const toast = useToast()
const { load, isStaff, isReadOnly } = useStaff()

// The recovery link signs the user in; without a session the link expired
await load()

type Schema = z.output<typeof newPasswordSchema>
const state = reactive<Partial<Schema>>({ password: '', confirm: '' })
const loading = ref(false)
const errorMessage = ref('')

const SUPABASE_ERRORS: Record<string, string> = {
  same_password: 'La contraseña nueva debe ser distinta de la anterior.',
  weak_password: 'Elige una contraseña más segura.',
  session_not_found: 'El enlace venció. Pide uno nuevo.',
  reauthentication_needed: 'El enlace venció. Pide uno nuevo.',
}

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  errorMessage.value = ''
  const { error } = await supabase.auth.updateUser({ password: event.data.password })
  loading.value = false

  if (error) {
    errorMessage.value = (error.code && SUPABASE_ERRORS[error.code]) || 'No pudimos guardar la contraseña. Inténtalo de nuevo.'
    return
  }
  toast.add({ title: 'Contraseña actualizada', color: 'success', icon: 'i-lucide-check' })
  await navigateTo(isStaff.value ? '/admin' : '/')
}
</script>

<template>
  <div class="container-ranti py-12">
    <div class="mx-auto max-w-md space-y-6 rounded-2xl border border-default bg-card p-8 shadow-sm">
      <h1 class="text-2xl font-bold">
        Nueva contraseña
      </h1>

      <template v-if="!user">
        <UAlert
          icon="i-lucide-link-2-off"
          color="warning"
          variant="soft"
          title="El enlace no es válido o ya venció"
          description="Los enlaces de recuperación duran una hora y se usan una sola vez."
        />
        <UButton
          to="/recuperar"
          label="Pedir un enlace nuevo"
          block
        />
      </template>

      <UAlert
        v-else-if="isReadOnly"
        icon="i-lucide-lock"
        color="info"
        variant="soft"
        title="La cuenta demo no puede cambiar su contraseña"
        description="Así sigue disponible para todos los visitantes."
      />

      <UForm
        v-else
        :schema="newPasswordSchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <p class="text-sm text-muted">
          Cuenta: <span class="font-medium text-highlighted">{{ user.email }}</span>
        </p>
        <UAlert
          v-if="errorMessage"
          color="error"
          variant="soft"
          :title="errorMessage"
        />
        <UFormField
          label="Contraseña nueva"
          name="password"
          help="Mínimo 8 caracteres, con letras y números."
        >
          <UInput
            v-model="state.password"
            type="password"
            autocomplete="new-password"
            class="w-full"
          />
        </UFormField>
        <UFormField
          label="Repite la contraseña"
          name="confirm"
        >
          <UInput
            v-model="state.confirm"
            type="password"
            autocomplete="new-password"
            class="w-full"
          />
        </UFormField>
        <UButton
          type="submit"
          block
          :loading="loading"
          label="Guardar contraseña"
        />
      </UForm>
    </div>
  </div>
</template>
