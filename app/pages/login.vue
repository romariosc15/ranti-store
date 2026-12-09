<script setup lang="ts">
import { z } from '~~/shared/schemas/zod'
import type { FormSubmitEvent } from '@nuxt/ui'

const supabase = useSupabaseClient()
const config = useRuntimeConfig()
const toast = useToast()

useSeoMeta({ title: 'Acceso de administrador', robots: 'noindex' })

const schema = z.object({
  email: z.email('Ingresa un correo válido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
})
type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({ email: '', password: '' })
const loading = ref(false)

// CAPTCHA (only when a Turnstile site key is configured)
const captchaEnabled = Boolean(config.public.turnstileSiteKey)
const captchaToken = ref('')
// If the widget itself fails, submitting stays possible: Supabase still
// rejects the attempt when CAPTCHA protection is on
const captchaFailed = ref(false)
const captcha = useTemplateRef<{ reset: () => void }>('captcha')
const hasDemo = computed(() => Boolean(config.public.demoEmail && config.public.demoPassword))

// Set by the admin panel when it signs the user out (useAdminSession)
const route = useRoute()
const sessionNotice = computed(() => ({
  inactiva: 'Por seguridad, el panel se cierra tras 30 minutos sin actividad. Vuelve a ingresar.',
  expirada: 'Por seguridad, las sesiones del panel duran como máximo 8 horas. Vuelve a ingresar.',
} as Record<string, string>)[String(route.query.sesion)])

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  const { error } = await supabase.auth.signInWithPassword({
    ...event.data,
    options: { captchaToken: captchaToken.value || undefined },
  })
  loading.value = false
  // Each token works once
  captcha.value?.reset()

  if (error) {
    toast.add({ title: 'No pudimos iniciar sesión', description: 'Revisa tu correo y contraseña.', color: 'error' })
    return
  }
  await navigateTo('/confirmar')
}

function useDemo() {
  state.email = config.public.demoEmail
  state.password = config.public.demoPassword
}
</script>

<template>
  <div class="container-ranti py-12">
    <div class="mx-auto max-w-md space-y-6 rounded-2xl border border-default bg-card p-8 shadow-sm">
      <div class="space-y-2">
        <h1 class="text-2xl font-bold">
          Acceso de administrador
        </h1>
        <p class="text-sm text-muted">
          Ingreso al panel de Ranti Store. Las compras no necesitan cuenta.
        </p>
      </div>

      <UAlert
        v-if="sessionNotice"
        color="warning"
        variant="soft"
        icon="i-lucide-timer"
        title="Cerramos tu sesión"
        :description="sessionNotice"
      />

      <UAlert
        v-if="hasDemo"
        icon="i-lucide-info"
        title="Cuenta de demostración"
        description="¿Quieres ver el panel? Entra con la cuenta demo en modo solo lectura."
        :actions="[{ label: 'Usar cuenta demo', onClick: useDemo }]"
      />

      <UForm
        :schema="schema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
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
        <UFormField
          label="Contraseña"
          name="password"
        >
          <template #hint>
            <ULink
              to="/recuperar"
              class="text-sm text-primary hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </ULink>
          </template>
          <UInput
            v-model="state.password"
            type="password"
            autocomplete="current-password"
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
          label="Ingresar"
        />
      </UForm>
    </div>
  </div>
</template>
