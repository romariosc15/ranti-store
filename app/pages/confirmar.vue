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
  <div
    class="flex min-h-[60vh] flex-col items-center justify-center gap-4"
    role="status"
  >
    <UIcon
      name="i-lucide-loader-circle"
      class="size-10 animate-spin text-primary"
      aria-hidden="true"
    />
    <p class="text-muted">
      Ingresando…
    </p>
  </div>
</template>
