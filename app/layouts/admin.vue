<script setup lang="ts">
const supabase = useSupabaseClient()
const { isReadOnly } = useStaff()

const links = [
  { label: 'Dashboard', icon: 'i-lucide-chart-line', to: '/admin' },
  { label: 'Productos', icon: 'i-lucide-package', to: '/admin/productos' },
  { label: 'Mensajes', icon: 'i-lucide-inbox', to: '/admin/mensajes' },
  { label: 'Reclamos', icon: 'i-lucide-book-open-text', to: '/admin/reclamos' },
  { label: 'Ver tienda', icon: 'i-lucide-store', to: '/' },
]

async function logout() {
  await supabase.auth.signOut()
  await navigateTo('/')
}
</script>

<template>
  <div class="min-h-screen md:grid md:grid-cols-[240px_1fr]">
    <a
      href="#contenido"
      class="skip-link"
    >Saltar al contenido</a>

    <aside class="border-b md:border-b-0 md:border-r border-default p-4 space-y-6">
      <p class="font-bold text-lg">
        Ranti <span class="text-primary">Admin</span>
      </p>
      <UNavigationMenu
        :items="links"
        orientation="vertical"
        aria-label="Panel de administración"
      />
      <UButton
        variant="ghost"
        color="neutral"
        icon="i-lucide-log-out"
        label="Cerrar sesión"
        @click="logout"
      />
    </aside>

    <main
      id="contenido"
      tabindex="-1"
      class="p-6 space-y-6"
    >
      <UAlert
        v-if="isReadOnly"
        icon="i-lucide-eye"
        color="info"
        variant="soft"
        title="Modo demostración"
        description="Puedes ver todo el panel, pero los cambios están desactivados."
      />
      <slot />
    </main>
  </div>
</template>
