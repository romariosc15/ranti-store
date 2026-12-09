<script setup lang="ts">
import { useFavoritesStore } from '~/stores/favorites'

const favorites = useFavoritesStore()
</script>

<template>
  <!-- Favorites live in localStorage: the count is only rendered in the browser -->
  <NuxtLink
    to="/favoritos"
    class="relative flex items-center rounded-lg p-1.5 hover:bg-elevated"
  >
    <UIcon
      name="i-lucide-heart"
      class="size-6 text-highlighted"
      aria-hidden="true"
    />
    <ClientOnly>
      <span
        v-if="favorites.count > 0"
        class="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-deal text-white text-xs font-bold flex items-center justify-center"
        aria-hidden="true"
      >
        {{ favorites.count }}
      </span>
    </ClientOnly>
    <span class="sr-only">Favoritos</span>
    <ClientOnly>
      <span class="sr-only">, {{ favorites.count }} productos</span>
    </ClientOnly>
  </NuxtLink>
</template>
