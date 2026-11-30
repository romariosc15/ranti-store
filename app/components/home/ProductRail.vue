<script setup lang="ts">
import type { ProductSummary } from '~/services/catalog'

defineProps<{ products: ProductSummary[], label: string }>()
</script>

<template>
  <UCarousel
    v-slot="{ item }"
    :items="products"
    arrows
    :aria-label="label"
    :ui="{
      item: 'basis-[75%] sm:basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/5 ps-4',
      container: '-ms-4 py-1',
      prev: 'start-0 -translate-x-1/2 sm:-start-2',
      next: 'end-0 translate-x-1/2 sm:-end-2',
    }"
    :prev="{ color: 'neutral', variant: 'outline', class: 'bg-default rounded-full' }"
    :next="{ color: 'neutral', variant: 'outline', class: 'bg-default rounded-full' }"
  >
    <ProductCard :product="item" />
  </UCarousel>
</template>
