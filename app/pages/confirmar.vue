<script setup lang="ts">
// Post sign-in landing page: waits for the session and redirects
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
