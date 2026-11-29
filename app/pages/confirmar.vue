<script setup lang="ts">
// Página de retorno tras iniciar sesión: espera la sesión y redirige
const user = useSupabaseUser()
const redirect = useSupabaseCookieRedirect()

useSeoMeta({ title: 'Ingresando…', robots: 'noindex' })

watch(user, () => {
  if (user.value) {
    navigateTo(redirect.pluck() || '/admin')
  }
}, { immediate: true })
</script>

<template>
  <p
    class="text-center text-muted"
    role="status"
  >
    Ingresando…
  </p>
</template>
