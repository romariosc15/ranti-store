<script setup lang="ts">
import { es } from '@nuxt/ui/locale'

// URL canónica de cada página: le dice a Google cuál es la dirección oficial.
// Se conservan solo los filtros que cambian el contenido indexable (categoría y
// marca); orden, búsqueda y demás parámetros apuntan a la misma página.
const route = useRoute()
const siteUrl = useRuntimeConfig().public.siteUrl as string
const canonical = computed(() => {
  if (!siteUrl) return undefined
  const url = new URL(route.path, siteUrl)
  for (const key of ['categoria', 'marca']) {
    const value = route.query[key]
    if (typeof value === 'string' && value) url.searchParams.set(key, value)
  }
  return url.toString()
})
useHead({ link: () => (canonical.value ? [{ rel: 'canonical', href: canonical.value }] : []) })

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
