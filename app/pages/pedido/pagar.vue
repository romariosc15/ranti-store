<script setup lang="ts">
import { FetchError } from 'ofetch'
import type { PaymentInput, PaymentResult } from '~~/shared/schemas/payment'
import { YAPE_MAX_CENTS } from '~~/shared/utils/payments'

// Client-only page with its own security policy (routeRules in nuxt.config.ts):
// always open it with a full page load.

useSeoMeta({ title: 'Pagar pedido', robots: 'noindex' })

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

const { mercadopagoPublicKey, paymentsTestMode } = useRuntimeConfig().public
const order = ref(readLastOrder())
if (!mercadopagoPublicKey || order.value?.payment) await navigateTo('/pedido/confirmado', { replace: true })

const methods = [
  { label: 'Tarjeta', value: 'card', icon: 'i-lucide-credit-card', slot: 'card' as const },
  { label: 'Yape', value: 'yape', icon: 'i-lucide-smartphone', slot: 'yape' as const },
]
const method = ref('card')
const error = ref('')
// A card token works once: after a failed attempt the form starts over
const attempt = ref(0)
const errorAlert = useTemplateRef('errorAlert')

watch(method, () => {
  error.value = ''
})

async function pay(payment: DistributiveOmit<PaymentInput, 'orderId'>) {
  if (!order.value) return
  error.value = ''
  try {
    const result = await $fetch<PaymentResult>('/api/pagos', {
      method: 'POST',
      body: { ...payment, orderId: order.value.orderId },
    })
    if (result.status !== 'rejected') {
      saveLastOrder({ ...order.value, payment: result.status })
      await navigateTo('/pedido/confirmado', { replace: true })
      return
    }
    error.value = result.message ?? 'El pago fue rechazado.'
  }
  catch (e) {
    error.value = (e instanceof FetchError && e.data?.message) || 'No pudimos conectar con la tienda. Revisa tu conexión e inténtalo de nuevo.'
  }
  if (payment.method === 'card') attempt.value++
  await nextTick()
  errorAlert.value?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}
</script>

<template>
  <div>
    <PageHeader
      title="Pagar pedido"
      :breadcrumbs="[{ label: 'Inicio', to: '/' }, { label: 'Pagar pedido' }]"
    />
    <div class="container-ranti py-8">
      <div
        v-if="!order"
        class="space-y-4"
      >
        <p class="text-muted">
          No encontramos un pedido por pagar en este navegador.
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
        <div class="space-y-6 min-w-0">
          <UAlert
            v-if="paymentsTestMode"
            color="info"
            variant="soft"
            icon="i-lucide-flask-conical"
            title="Modo de prueba: no uses datos reales"
          >
            <template #description>
              <p v-if="method === 'card'">
                Tarjeta <strong>5031 7557 3453 0604</strong>, vencimiento <strong>11/30</strong>, código <strong>123</strong>.
                Como titular escribe <strong>APRO</strong> para aprobar el pago o <strong>FUND</strong> para simular que no hay saldo.
              </p>
              <p v-else>
                Celular <strong>111111111</strong> para aprobar el pago o <strong>111111113</strong> para simular que no hay saldo.
                Código <strong>123456</strong>.
              </p>
            </template>
          </UAlert>

          <div
            ref="errorAlert"
            role="alert"
          >
            <UAlert
              v-if="error"
              color="error"
              variant="soft"
              icon="i-lucide-circle-x"
              title="No se completó el pago"
              :description="error"
            />
          </div>

          <UTabs
            v-model="method"
            :items="methods"
            class="w-full"
          >
            <template #card>
              <PaymentCardForm
                :key="attempt"
                :amount-cents="order.totalCents"
                :email="order.email"
                :dni="order.dni"
                :pay="pay"
              />
            </template>
            <template #yape>
              <UAlert
                v-if="order.totalCents > YAPE_MAX_CENTS"
                color="warning"
                variant="soft"
                icon="i-lucide-info"
                title="Este pedido supera el límite de Yape"
                :description="`Yape acepta pagos de hasta ${formatPEN(YAPE_MAX_CENTS)}. Usa la pestaña Tarjeta.`"
              />
              <PaymentYapeForm
                v-else
                :amount-cents="order.totalCents"
                :pay="pay"
              />
            </template>
          </UTabs>
        </div>

        <OrderSummary
          :subtotal-cents="order.subtotalCents"
          :shipping-cents="order.shippingCents"
          placed
        >
          <p class="text-sm border-t border-default pt-3">
            Pedido <strong>#{{ order.orderNumber }}</strong>
          </p>
          <p class="text-xs text-muted">
            Mercado Pago procesa el pago. La tienda nunca ve ni guarda los datos de tu tarjeta.
          </p>
        </OrderSummary>
      </div>
    </div>
  </div>
</template>
