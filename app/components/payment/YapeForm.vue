<script setup lang="ts">
import { yapeFormSchema, type PaymentInput } from '~~/shared/schemas/payment'

type YapePayment = Omit<Extract<PaymentInput, { method: 'yape' }>, 'orderId'>

const props = defineProps<{
  amountCents: number
  pay: (payment: YapePayment) => Promise<void>
}>()

const loadMercadoPago = useMercadoPago()
const state = reactive({ phone: '', otp: '' })
const error = ref('')

async function onSubmit() {
  error.value = ''
  let token: string
  try {
    const mercadoPago = await loadMercadoPago()
    token = (await mercadoPago.yape({ otp: state.otp, phoneNumber: state.phone }).create()).id
  }
  catch {
    error.value = 'No pudimos validar el código con Yape. Revisa el celular y genera un código nuevo.'
    return
  }
  await props.pay({ method: 'yape', token, phone: state.phone })
  // Codes are single-use
  state.otp = ''
}
</script>

<template>
  <UForm
    v-slot="{ loading }"
    :schema="yapeFormSchema"
    :state="state"
    class="space-y-4"
    @submit="onSubmit"
  >
    <p class="text-sm text-muted">
      En tu app Yape, abre el menú y entra a <strong>Código de aprobación</strong>. Escríbelo aquí antes de que venza.
    </p>
    <div class="grid sm:grid-cols-2 gap-4">
      <UFormField
        label="Celular de tu Yape"
        name="phone"
        required
      >
        <UInput
          v-model="state.phone"
          type="tel"
          inputmode="numeric"
          autocomplete="tel-national"
          maxlength="9"
          class="w-full"
        />
      </UFormField>
      <UFormField
        label="Código de aprobación"
        name="otp"
        required
        hint="6 dígitos"
      >
        <UInput
          v-model="state.otp"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength="6"
          class="w-full"
        />
      </UFormField>
    </div>
    <UAlert
      v-if="error"
      color="error"
      variant="soft"
      icon="i-lucide-circle-x"
      role="alert"
      :title="error"
    />
    <UButton
      type="submit"
      block
      size="lg"
      icon="i-lucide-lock"
      :loading="loading"
      :label="`Pagar ${formatPEN(amountCents)} con Yape`"
    />
  </UForm>
</template>
