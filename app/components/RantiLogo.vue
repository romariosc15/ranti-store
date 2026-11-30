<script setup lang="ts">
withDefaults(defineProps<{ inverted?: boolean }>(), { inverted: false })
</script>

<template>
  <span class="inline-flex items-center gap-2">
    <!-- Isotipo: dos flechas que se cruzan (ranti = "intercambio" en quechua) -->
    <svg
      viewBox="0 0 40 40"
      class="size-9 shrink-0"
      aria-hidden="true"
    >
      <rect
        width="40"
        height="40"
        rx="11"
        class="fill-primary"
      />
      <path
        d="M11 16h15l-4-4M29 24H14l4 4"
        fill="none"
        stroke="white"
        stroke-width="3.2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <span
      class="text-2xl font-extrabold tracking-tight leading-none"
      :class="inverted ? 'text-white' : 'text-highlighted'"
    >
      ranti<span :class="inverted ? 'text-primary-300' : 'text-primary'">.</span>
    </span>
  </span>
</template>
