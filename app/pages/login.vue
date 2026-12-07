<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

const supabase = useSupabaseClient()
const config = useRuntimeConfig()
const toast = useToast()

useSeoMeta({ title: 'Ingresar', robots: 'noindex' })

const schema = z.object({
  email: z.email('Ingresa un correo válido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
})
type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({ email: '', password: '' })
const loading = ref(false)
const hasDemo = computed(() => Boolean(config.public.demoEmail && config.public.demoPassword))

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  const { error } = await supabase.auth.signInWithPassword(event.data)
  loading.value = false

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
      <h1 class="text-2xl font-bold">
        Ingresar
      </h1>

      <UAlert
        v-if="hasDemo"
        icon="i-lucide-info"
        title="Cuenta de demostración"
        description="Explora el panel en modo solo lectura."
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
        <UButton
          type="submit"
          block
          :loading="loading"
          label="Ingresar"
        />
      </UForm>
    </div>
  </div>
</template>
