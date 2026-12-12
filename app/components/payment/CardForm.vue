<script setup lang="ts">
import type { CardFormData } from '~/composables/useMercadoPago'
import type { PaymentInput } from '~~/shared/schemas/payment'

// Card form rendered by Mercado Pago (Card Payment Brick). The card number and
// the security code live in its own iframes.

type CardPayment = Omit<Extract<PaymentInput, { method: 'card' }>, 'orderId'>

const props = defineProps<{
  amountCents: number
  email: string
  dni?: string
  /** Resolves once the payment is answered; the button stays busy until then */
  pay: (payment: CardPayment) => Promise<void>
}>()

const CONTAINER_ID = 'card-payment-brick'
const loadMercadoPago = useMercadoPago()
const status = ref<'loading' | 'ready' | 'failed'>('loading')
let brick: { unmount: () => void } | undefined
let unmounted = false

async function submit(form: CardFormData, additional?: { paymentTypeId?: CardPayment['cardType'] }) {
  const { type, number } = form.payer?.identification ?? {}
  await props.pay({
    method: 'card',
    token: form.token,
    cardBrand: form.payment_method_id,
    cardType: additional?.paymentTypeId ?? 'credit_card',
    installments: Number(form.installments) || 1,
    identification: type && number ? { type, number } : undefined,
  })
}

async function render() {
  status.value = 'loading'
  try {
    const mercadoPago = await loadMercadoPago()
    const created = await mercadoPago.bricks().create('cardPayment', CONTAINER_ID, {
      initialization: {
        amount: props.amountCents / 100,
        payer: {
          email: props.email,
          identification: props.dni ? { type: 'DNI', number: props.dni } : undefined,
        },
      },
      customization: {
        paymentMethods: { maxInstallments: 12 },
        visual: { hideFormTitle: true },
      },
      callbacks: {
        onReady: () => { status.value = 'ready' },
        onSubmit: submit,
        onError: (error: unknown) => {
          // Also called for harmless warnings while typing
          console.warn('[card form]', error)
        },
      },
    })
    if (unmounted) created.unmount()
    else brick = created
  }
  catch {
    status.value = 'failed'
  }
}

onMounted(render)
onBeforeUnmount(() => {
  unmounted = true
  brick?.unmount()
})
</script>

<template>
  <div>
    <div
      v-if="status === 'loading'"
      class="space-y-4"
      role="status"
      aria-label="Cargando el formulario de tarjeta"
    >
      <USkeleton
        v-for="n in 5"
        :key="n"
        class="h-12"
      />
    </div>
    <UAlert
      v-if="status === 'failed'"
      color="error"
      variant="soft"
      icon="i-lucide-wifi-off"
      title="No pudimos cargar el formulario de tarjeta"
      description="Revisa tu conexión o desactiva el bloqueador de anuncios en esta página."
      :actions="[{ label: 'Reintentar', color: 'error', variant: 'outline', onClick: () => { render() } }]"
    />
    <div :id="CONTAINER_ID" />
  </div>
</template>
