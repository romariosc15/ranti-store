<script setup lang="ts">
import { es } from '@nuxt/ui/locale'

// Marca cuando Vue terminó de activar la página: las pruebas E2E esperan
// esta señal antes de hacer clic (antes de eso los botones no responden)
onMounted(() => {
  document.documentElement.dataset.hydrated = 'true'
})
</script>

<template>
  <!-- Textos internos de Nuxt UI (botones del carrusel, cerrar, etc.) en español -->
  <UApp :locale="es">
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
