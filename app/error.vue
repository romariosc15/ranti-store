<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)

useSeoMeta({
  title: notFound.value ? 'Página no encontrada' : 'Algo salió mal',
  robots: 'noindex',
})
</script>

<template>
  <UApp>
    <main class="min-h-screen flex flex-col items-center justify-center gap-4 p-8 text-center">
      <p class="text-6xl font-bold text-primary">
        {{ error.statusCode }}
      </p>
      <h1 class="text-2xl font-semibold">
        {{ notFound ? 'No encontramos esta página' : 'Estamos teniendo problemas técnicos' }}
      </h1>
      <p class="text-muted max-w-md">
        {{ notFound
          ? 'Puede que el producto ya no esté disponible o que el enlace esté mal escrito.'
          : 'Vuelve a intentarlo en unos minutos.' }}
      </p>
      <UButton
        label="Volver al inicio"
        @click="clearError({ redirect: '/' })"
      />
    </main>
  </UApp>
</template>
