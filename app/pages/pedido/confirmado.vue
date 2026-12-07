<script setup lang="ts">
import type { CheckoutResult } from '~~/shared/schemas/checkout'

useSeoMeta({ title: 'Pedido registrado', robots: 'noindex' })

const order = ref<(CheckoutResult & { email: string }) | null>(null)

onMounted(() => {
  try {
    order.value = JSON.parse(sessionStorage.getItem('ranti-last-order') ?? 'null')
  }
  catch {
    order.value = null
  }
})

// Older sessions may still hold an order without a number
const shortId = computed(() => order.value?.orderNumber || order.value?.orderId.slice(0, 8).toUpperCase())
</script>

<template>
  <div class="container-ranti mx-auto max-w-lg text-center space-y-6 py-12">
    <UIcon
      name="i-lucide-circle-check"
      class="size-16 text-success"
      aria-hidden="true"
    />
    <h1 class="text-2xl font-bold">
      ¡Gracias por tu compra!
    </h1>

    <template v-if="order">
      <p>
        Registramos tu pedido <strong>#{{ shortId }}</strong>.
        Te enviaremos el detalle a <strong>{{ order.email }}</strong>.
      </p>
      <OrderSummary
        class="text-left"
        :subtotal-cents="order.subtotalCents"
        :shipping-cents="order.shippingCents"
      />
      <UAlert
        icon="i-lucide-info"
        color="info"
        variant="soft"
        title="Pago pendiente"
        description="Esta es una demo: la integración de pagos con Culqi, Izipay y Mercado Pago es el siguiente paso."
      />
    </template>
    <p
      v-else
      class="text-muted"
    >
      No encontramos un pedido reciente en este navegador.
    </p>

    <UButton
      to="/productos"
      label="Seguir comprando"
    />
  </div>
</template>
