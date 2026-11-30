<script setup lang="ts">
import { FetchError } from 'ofetch'

const email = ref('')
const status = ref<'idle' | 'loading' | 'done' | 'error'>('idle')
const message = ref('')

async function subscribe() {
  status.value = 'loading'
  try {
    await $fetch('/api/newsletter', { method: 'POST', body: { email: email.value } })
    status.value = 'done'
    message.value = '¡Listo! Te avisaremos de las mejores ofertas.'
    email.value = ''
  }
  catch (error) {
    status.value = 'error'
    message.value = (error instanceof FetchError && error.data?.message) || 'No pudimos suscribirte, inténtalo de nuevo.'
  }
}
</script>

<template>
  <article class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 to-cyan-800 p-6 text-white min-h-44 flex flex-col justify-between">
    <div>
      <h2 class="text-xl font-bold">
        Únete al club Ranti
      </h2>
      <p class="mt-1 text-sm text-white/90">
        Ofertas exclusivas y lanzamientos antes que nadie.
      </p>
    </div>
    <form
      class="mt-4 flex rounded-lg bg-white p-1"
      @submit.prevent="subscribe"
    >
      <label
        for="newsletter-email"
        class="sr-only"
      >Correo electrónico</label>
      <input
        id="newsletter-email"
        v-model="email"
        type="email"
        required
        autocomplete="email"
        placeholder="tu@correo.com"
        class="min-w-0 flex-1 bg-transparent px-3 text-sm text-neutral-900 placeholder:text-neutral-500 outline-none"
      >
      <UButton
        type="submit"
        label="Suscribirme"
        :loading="status === 'loading'"
      />
    </form>
    <p
      class="mt-2 min-h-5 text-sm"
      role="status"
    >
      {{ status === 'done' || status === 'error' ? message : '' }}
    </p>
  </article>
</template>
