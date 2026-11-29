<script setup lang="ts">
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()
</script>

<template>
  <!-- El carrito vive en localStorage: el contador solo se muestra en el navegador -->
  <UButton
    to="/carrito"
    variant="ghost"
    color="neutral"
    icon="i-lucide-shopping-cart"
    class="relative"
  >
    <span class="sr-only">Carrito</span>
    <ClientOnly>
      <span
        v-if="cart.count > 0"
        class="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-primary text-inverted text-xs font-bold flex items-center justify-center"
      >
        {{ cart.count }}<span class="sr-only"> productos</span>
      </span>
    </ClientOnly>
  </UButton>
</template>
