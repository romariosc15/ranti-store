<script setup lang="ts">
import type { ProductSummary } from '~/services/catalog'

const props = defineProps<{ product: ProductSummary }>()

const discount = computed(() => discountPercent(props.product.price_cents, props.product.compare_at_cents))
const image = computed(() => props.product.images[0])
</script>

<template>
  <article class="group relative flex flex-col rounded-lg border border-default p-4 hover:shadow-md transition">
    <div class="aspect-square rounded-md bg-elevated flex items-center justify-center overflow-hidden mb-4">
      <NuxtImg
        v-if="image"
        :src="image"
        :alt="product.name"
        width="400"
        height="400"
        loading="lazy"
        class="object-cover"
      />
      <UIcon
        v-else
        name="i-lucide-cpu"
        class="size-16 text-dimmed"
        aria-hidden="true"
      />
    </div>

    <p
      v-if="product.brand"
      class="text-xs uppercase tracking-wide text-muted"
    >
      {{ product.brand.name }}
    </p>
    <h3 class="font-semibold">
      <!-- El enlace cubre toda la tarjeta (::after) pero solo el nombre es el texto accesible -->
      <NuxtLink
        :to="`/productos/${product.slug}`"
        class="after:absolute after:inset-0 focus-visible:outline-2"
      >
        {{ product.name }}
      </NuxtLink>
    </h3>

    <div class="mt-auto pt-3 flex items-baseline gap-2">
      <p class="text-lg font-bold">
        {{ formatPEN(product.price_cents) }}
      </p>
      <p
        v-if="discount"
        class="text-sm text-muted line-through"
      >
        <span class="sr-only">Antes:</span>
        {{ formatPEN(product.compare_at_cents!) }}
      </p>
      <UBadge
        v-if="discount"
        color="primary"
        variant="soft"
        :label="`-${discount}%`"
      />
    </div>
    <p
      v-if="product.stock === 0"
      class="text-sm text-error mt-1"
    >
      Agotado
    </p>
  </article>
</template>
