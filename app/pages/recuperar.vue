<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { z } from 'zod'
import { recoverPasswordSchema } from '~~/shared/schemas/password'

useSeoMeta({ title: 'Recuperar contraseña', robots: 'noindex' })

const supabase = useSupabaseClient()
const config = useRuntimeConfig()

type Schema = z.output<typeof recoverPasswordSchema>
const state = reactive<Partial<Schema>>({ email: '' })
const loading = ref(false)
const sent = ref(false)
const failed = ref<'rate-limit' | 'other' | null>(null)

// CAPTCHA (only when a Turnstile site key is configured)
const captchaEnabled = Boolean(config.public.turnstileSiteKey)
const captchaToken = ref('')
// If the widget itself fails, submitting stays possible: Supabase still
// rejects the attempt when CAPTCHA protection is on
const captchaFailed = ref(false)
const captcha = useTemplateRef<{ reset: () => void }>('captcha')

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  failed.value = null

  // Demo account: its password is public and must not change
  if (event.data.email.toLowerCase() === config.public.demoEmail?.toLowerCase()) {
    loading.value = false
    sent.value = true
    return
  }

  const { error } = await supabase.auth.resetPasswordForEmail(event.data.email, {
    redirectTo: `${window.location.origin}/nueva-clave`,
    captchaToken: captchaToken.value || undefined,
  })
  loading.value = false
  // Each token works once
  captcha.value?.reset()

  // Unknown emails get the same answer, so nobody can find out who has an account
  if (error && error.status !== 400 && error.status !== 404) {
    console.error('Password recovery failed:', error.status, error.code)
    failed.value = error.status === 429 ? 'rate-limit' : 'other'
    return
  }
  sent.value = true
}
</script>

<template>
  <div class="container-ranti py-12">
    <div class="mx-auto max-w-md space-y-6 rounded-2xl border border-default bg-card p-8 shadow-sm">
      <div class="space-y-2">
        <h1 class="text-2xl font-bold">
          Recuperar contraseña
        </h1>
        <p class="text-sm text-muted">
          Te enviaremos un enlace para crear una contraseña nueva.
        </p>
      </div>

      <UAlert
        v-if="sent"
        icon="i-lucide-mail-check"
        color="success"
        variant="soft"
        title="Revisa tu correo"
        description="Si el correo está registrado, recibirás un enlace en unos minutos. Revisa también la carpeta de spam."
        role="status"
      />

      <UForm
        v-else
        :schema="recoverPasswordSchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UAlert
          v-if="failed"
          color="error"
          variant="soft"
          title="No pudimos enviar el enlace"
          :description="failed === 'rate-limit'
            ? 'Se enviaron demasiados correos en poco tiempo. Revisa si ya te llegó uno o inténtalo en una hora.'
            : 'Espera unos minutos y vuelve a intentarlo.'"
        />
        <UFormField
          label="Correo"
          name="email"
        >
          <UInput
            v-model="state.email"
            type="email"
            autocomplete="email"
            class="w-full"
          />
        </UFormField>
        <TurnstileWidget
          ref="captcha"
          v-model="captchaToken"
          v-model:failed="captchaFailed"
        />
        <UButton
          type="submit"
          block
          :loading="loading"
          :disabled="captchaEnabled && !captchaToken && !captchaFailed"
          label="Enviar enlace"
        />
      </UForm>

      <ULink
        to="/login"
        class="inline-flex items-center gap-1 text-sm text-primary hover:underline"
      >
        <UIcon
          name="i-lucide-arrow-left"
          class="size-4"
          aria-hidden="true"
        />
        Volver a ingresar
      </ULink>
    </div>
  </div>
</template>
