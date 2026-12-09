<script setup lang="ts">
import type { ProductSummary } from '~/services/catalog'
import { useCartStore } from '~/stores/cart'

const props = withDefaults(defineProps<{
  product: ProductSummary
  compact?: boolean
  /** Above the fold: load the photo right away instead of lazily (faster LCP). */
  priority?: boolean
}>(), { compact: false, priority: false })

const media = useMediaUrl()
const img = useResponsiveImage()
const cart = useCartStore()
const toast = useToast()

const discount = computed(() => discountPercent(props.product.price_cents, props.product.compare_at_cents))
const image = computed(() => media(props.product.images[0]))
const soldOut = computed(() => props.product.stock === 0)
const lowStock = computed(() => props.product.stock > 0 && isLowStock(props.product.stock))

function addToCart() {
  const before = cart.find(props.product.id)?.quantity ?? 0
  const after = cart.add({
    productId: props.product.id,
    slug: props.product.slug,
    name: props.product.name,
    priceCents: props.product.price_cents,
    image: props.product.images[0],
    stock: props.product.stock,
  })
  toast.add(after > before
    ? { title: 'Agregado al carrito', description: props.product.name, color: 'success', actions: [{ label: 'Ver carrito', to: '/carrito' }] }
    : { title: 'Ya tienes el máximo disponible', description: props.product.name, color: 'warning' })
}
</script>

<template>
  <!-- Compact version: horizontal row for lists ("Más para ti") -->
  <article
    v-if="compact"
    class="group relative flex items-center gap-4 rounded-xl border border-default bg-card p-3 hover:shadow-md transition"
  >
    <div class="size-20 shrink-0 rounded-lg bg-surface overflow-hidden">
      <img
        v-if="image"
        v-bind="img(product.images[0], 80, '80px')"
        alt=""
        width="80"
        height="80"
        loading="lazy"
        class="size-full object-cover"
      >
    </div>
    <div class="min-w-0">
      <h3 class="text-sm font-semibold line-clamp-2">
        <NuxtLink
          :to="`/productos/${product.slug}`"
          class="after:absolute after:inset-0"
        >
          {{ product.name }}
        </NuxtLink>
      </h3>
      <p class="mt-1 font-bold text-highlighted">
        {{ formatPEN(product.price_cents) }}
        <span
          v-if="discount"
          class="ml-1 text-xs font-normal text-muted line-through"
        ><span class="sr-only">Antes:</span>{{ formatPEN(product.compare_at_cents!) }}</span>
      </p>
    </div>
  </article>

  <article
    v-else
    class="group relative flex h-full flex-col rounded-2xl border border-default bg-card p-3 transition hover:border-primary/40 hover:shadow-lg"
  >
    <div class="relative aspect-square overflow-hidden rounded-xl bg-surface">
      <img
        v-if="image"
        v-bind="img(product.images[0], 320, '(min-width: 768px) 300px, 50vw')"
        :alt="product.name"
        width="400"
        height="400"
        :loading="priority ? 'eager' : 'lazy'"
        :fetchpriority="priority ? 'high' : undefined"
        class="size-full object-cover transition duration-300 group-hover:scale-105"
      >
      <div
        v-else
        class="size-full flex items-center justify-center"
      >
        <UIcon
          name="i-lucide-cpu"
          class="size-16 text-dimmed"
          aria-hidden="true"
        />
      </div>

      <!-- Above the card link (::after), so it stays clickable -->
      <div class="absolute right-2 top-2 z-10 flex flex-col gap-2">
        <FavoriteButton
          :product="product"
          variant="icon"
        />
        <CompareButton
          :product="product"
          variant="icon"
        />
      </div>
      <div class="absolute left-2 top-2 flex flex-col items-start gap-1">
        <span
          v-if="discount"
          class="inline-flex items-center gap-1 rounded-full bg-deal px-2.5 py-1 text-xs font-bold text-white"
        >
          <UIcon
            name="i-lucide-flame"
            class="size-3.5"
            aria-hidden="true"
          />
          -{{ discount }}%
        </span>
        <span
          v-if="soldOut"
          class="rounded-full bg-neutral-800 px-2.5 py-1 text-xs font-bold text-white"
        >Agotado</span>
        <span
          v-else-if="lowStock"
          class="rounded-full bg-warn px-2.5 py-1 text-xs font-bold text-neutral-900"
        >¡Últimas {{ product.stock }}!</span>
      </div>
    </div>

    <div class="flex flex-1 flex-col pt-3 px-1">
      <p
        v-if="product.brand"
        class="text-xs font-medium uppercase tracking-wide text-muted"
      >
        {{ product.brand.name }}
      </p>
      <h3 class="mt-0.5 font-semibold leading-snug line-clamp-2 min-h-[2.75em]">
        <!-- The link covers the whole card (::after); the button stays on top -->
        <NuxtLink
          :to="`/productos/${product.slug}`"
          class="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-2"
        >
          {{ product.name }}
        </NuxtLink>
      </h3>

      <div class="mt-2 flex flex-wrap items-baseline gap-x-2">
        <p class="text-lg font-extrabold text-highlighted">
          {{ formatPEN(product.price_cents) }}
        </p>
        <p
          v-if="discount"
          class="text-sm text-muted line-through"
        >
          <span class="sr-only">Antes:</span>
          {{ formatPEN(product.compare_at_cents!) }}
        </p>
      </div>

      <UButton
        class="relative z-10 mt-3 justify-center"
        block
        icon="i-lucide-shopping-cart"
        :label="soldOut ? 'Agotado' : 'Agregar al carrito'"
        :disabled="soldOut"
        :aria-label="soldOut ? `Agotado: ${product.name}` : `Agregar al carrito: ${product.name}`"
        @click="addToCart"
      />
    </div>
  </article>
</template>
