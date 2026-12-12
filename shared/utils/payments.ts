/** Attempts allowed per order: enough for typos, too few to test stolen cards. */
export const MAX_PAYMENT_ATTEMPTS = 10

/** Mercado Pago refuses Yape payments above S/ 2,000. */
export const YAPE_MAX_CENTS = 200_000

/** A charge that never answered stops blocking the order after this time. */
export const PAYMENT_LOCK_MS = 2 * 60 * 1000

/** Relevant part of a Mercado Pago order (Orders API). */
export interface MercadoPagoOrder {
  id: string
  external_reference?: string
  total_amount?: string
  status: string
  status_detail?: string
  transactions?: { payments?: { status?: string, status_detail?: string }[] }
}

export type SettledState = 'approved' | 'in_review' | 'rejected' | 'refunded'

/** Translates the status of a Mercado Pago order into ours. */
export function paymentStateOf(order: Pick<MercadoPagoOrder, 'status'>): SettledState {
  switch (order.status) {
    case 'processed': return 'approved'
    // Disputed by the buyer's bank: it was paid, staff follows it up in Mercado Pago
    case 'charged_back': return 'approved'
    case 'refunded': return 'refunded'
    case 'failed':
    case 'canceled':
    case 'cancelled':
    case 'expired': return 'rejected'
    default: return 'in_review' // created, processing, action_required
  }
}

// https://www.mercadopago.com.pe/developers/es/docs/checkout-api-orders/payment-management/status/transaction-status
const REJECTIONS: Record<string, string> = {
  insufficient_amount: 'No tienes saldo suficiente. Prueba con otro medio de pago.',
  card_insufficient_amount: 'No tienes saldo suficiente. Prueba con otro medio de pago.',
  amount_limit_exceeded: 'El monto supera el límite de tu medio de pago. Prueba con otro.',
  bad_filled_card_data: 'Algún dato no es correcto. Revísalo e inténtalo de nuevo.',
  invalid_card_token: 'Los datos de pago no son válidos o vencieron. Ingrésalos de nuevo.',
  card_disabled: 'La tarjeta no está activa. Comunícate con tu banco o usa otra.',
  required_call_for_authorize: 'Tu banco necesita que autorices el pago. Llámalo e inténtalo de nuevo.',
  max_attempts_exceeded: 'Superaste el límite de intentos. Usa otro medio de pago.',
  invalid_installments: 'La tarjeta no acepta ese número de cuotas.',
  rejected_by_issuer: 'Tu banco rechazó el pago. Prueba con otro medio de pago.',
  high_risk: 'No pudimos aprobar el pago por seguridad. Prueba con otro medio de pago.',
}

export const GENERIC_REJECTION = 'No pudimos procesar el pago. Prueba de nuevo o usa otro medio de pago.'

export function rejectionMessage(order: MercadoPagoOrder): string {
  const detail = order.transactions?.payments?.at(-1)?.status_detail ?? order.status_detail ?? ''
  return REJECTIONS[detail] ?? GENERIC_REJECTION
}

/** 15050 → "150.50", the format Mercado Pago expects. */
export function centsToAmount(cents: number): string {
  return (cents / 100).toFixed(2)
}
