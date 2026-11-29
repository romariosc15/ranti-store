<script setup lang="ts">
import { useCartStore } from '~/stores/cart'

const cart = useCartStore()

useSeoMeta({ title: 'Carrito', robots: 'noindex' })
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold">
      Carrito
    </h1>

    <!-- El contenido depende de localStorage: se renderiza solo en el navegador -->
    <ClientOnly>
      <div
        v-if="cart.isEmpty"
        class="text-center py-16 space-y-4"
      >
        <UIcon
          name="i-lucide-shopping-cart"
          class="size-12 text-dimmed"
          aria-hidden="true"
        />
        <p class="text-muted">
          Tu carrito está vacío.
        </p>
        <UButton
          to="/productos"
          label="Ver productos"
        />
      </div>

      <div
        v-else
        class="grid lg:grid-cols-[1fr_360px] gap-8 items-start"
      >
        <ul
          class="divide-y divide-default border border-default rounded-lg"
          aria-label="Productos en el carrito"
        >
          <li
            v-for="item in cart.items"
            :key="item.productId"
            class="flex flex-wrap items-center gap-4 p-4"
          >
            <div class="size-16 rounded-md bg-elevated flex items-center justify-center shrink-0 overflow-hidden">
              <NuxtImg
                v-if="item.image"
                :src="item.image"
                alt=""
                width="64"
                height="64"
              />
              <UIcon
                v-else
                name="i-lucide-cpu"
                class="size-8 text-dimmed"
                aria-hidden="true"
              />
            </div>
            <div class="flex-1 min-w-40">
              <NuxtLink
                :to="`/productos/${item.slug}`"
                class="font-medium hover:text-primary"
              >
                {{ item.name }}
              </NuxtLink>
              <p class="text-sm text-muted">
                {{ formatPEN(item.priceCents) }} c/u
              </p>
            </div>
            <UInputNumber
              :model-value="item.quantity"
              :min="1"
              :max="Math.min(item.stock, 10)"
              :aria-label="`Cantidad de ${item.name}`"
              class="w-28"
              @update:model-value="(q) => q && cart.setQuantity(item.productId, q)"
            />
            <p class="w-28 text-right font-semibold">
              {{ formatPEN(item.priceCents * item.quantity) }}
            </p>
            <UButton
              variant="ghost"
              color="neutral"
              icon="i-lucide-trash-2"
              :aria-label="`Quitar ${item.name} del carrito`"
              @click="cart.remove(item.productId)"
            />
          </li>
        </ul>

        <OrderSummary
          :subtotal-cents="cart.subtotalCents"
          :shipping-cents="shippingCost(cart.subtotalCents, null)"
        >
          <UButton
            to="/checkout"
            block
            size="lg"
            label="Continuar con la compra"
            trailing-icon="i-lucide-arrow-right"
          />
        </OrderSummary>
      </div>

      <template #fallback>
        <p
          class="text-muted"
          role="status"
        >
          Cargando carrito…
        </p>
      </template>
    </ClientOnly>
  </div>
</template>
