<script setup lang="ts">
const user = useSupabaseUser()

const nav = [
  { label: 'Productos', to: '/productos' },
  { label: 'Laptops', to: '/productos?categoria=laptops' },
  { label: 'Celulares', to: '/productos?categoria=celulares' },
  { label: 'Audio', to: '/productos?categoria=audio' },
]
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <a
      href="#contenido"
      class="skip-link"
    >Saltar al contenido</a>

    <header class="border-b border-default">
      <div class="mx-auto max-w-7xl px-4 h-16 flex items-center gap-6">
        <NuxtLink
          to="/"
          class="font-bold text-lg"
        >
          Ranti <span class="text-primary">Store</span>
        </NuxtLink>

        <nav
          aria-label="Principal"
          class="hidden md:block"
        >
          <ul class="flex gap-4 text-sm">
            <li
              v-for="item in nav"
              :key="item.to"
            >
              <NuxtLink
                :to="item.to"
                class="hover:text-primary"
              >
                {{ item.label }}
              </NuxtLink>
            </li>
          </ul>
        </nav>

        <div class="ml-auto flex items-center gap-2">
          <UColorModeButton />
          <CartButton />
          <UButton
            v-if="user"
            to="/admin"
            variant="ghost"
            icon="i-lucide-layout-dashboard"
            label="Panel"
          />
          <UButton
            v-else
            to="/login"
            variant="ghost"
            icon="i-lucide-user"
            label="Ingresar"
          />
        </div>
      </div>
    </header>

    <main
      id="contenido"
      tabindex="-1"
      class="flex-1 mx-auto w-full max-w-7xl px-4 py-8"
    >
      <slot />
    </main>

    <footer class="border-t border-default text-sm text-muted">
      <div class="mx-auto max-w-7xl px-4 py-8 flex flex-col md:flex-row gap-2 justify-between">
        <p>© {{ new Date().getFullYear() }} Ranti Store · Proyecto de demostración</p>
        <p>Precios en soles (S/) con IGV incluido.</p>
      </div>
    </footer>
  </div>
</template>
