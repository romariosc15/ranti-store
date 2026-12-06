<script setup lang="ts">
import { es } from '@nuxt/ui/locale'

// Canonical URL for every page: tells Google which address is the official one.
// Only filters that change the indexable content are kept (category and
// brand); sorting, search and other parameters point to the same page.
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

// Flags when Vue has finished hydrating the page: E2E tests wait for this
// signal before clicking (until then buttons do not respond)
onMounted(() => {
  document.documentElement.dataset.hydrated = 'true'
})
</script>

<template>
  <!-- Nuxt UI built-in labels (carousel buttons, close, etc.) in Spanish -->
  <!-- Toasts at the top so they never cover the comparison bar at the bottom -->
  <UApp
    :locale="es"
    :toaster="{ position: 'top-right' }"
  >
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
