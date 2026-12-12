import { serverSupabaseServiceRole } from '#supabase/server'
import { paymentSchema, type PaymentInput, type PaymentResult } from '~~/shared/schemas/payment'
import type { Database } from '~~/shared/types/database'
import { centsToAmount, GENERIC_REJECTION, MAX_PAYMENT_ATTEMPTS, PAYMENT_LOCK_MS, rejectionMessage, YAPE_MAX_CENTS, type MercadoPagoOrder } from '~~/shared/utils/payments'

// Charges a pending order with Mercado Pago. The amount comes from the order in
// the database. The order id is a random UUID only its buyer received.
export default defineEventHandler(async (event): Promise<PaymentResult> => {
  if (!useRuntimeConfig(event).mercadopagoAccessToken) {
    throw createError({ statusCode: 503, message: 'Los pagos en línea no están disponibles por ahora' })
  }

  const parsed = await readValidatedBody(event, body => paymentSchema.safeParse(body))
  if (!parsed.success) throw createError({ statusCode: 422, message: 'Datos de pago no válidos' })
  const input = parsed.data

  const db = serverSupabaseServiceRole<Database>(event)
  const { data: order, error } = await db
    .from('orders')
    .select('id, email, status, total_cents, document_type, document_number, payment_state, payment_attempts, payment_started_at, items:order_items(quantity, product:products(name, stock))')
    .eq('id', input.orderId)
    .maybeSingle()

  if (error) {
    console.error('[pagos]', error)
    throw createError({ statusCode: 503, message: 'Servicio no disponible' })
  }
  if (!order) throw createError({ statusCode: 404, message: 'No encontramos tu pedido' })
  if (order.payment_state === 'approved') return { status: 'approved' }
  if (order.status !== 'pending') throw createError({ statusCode: 409, message: 'Este pedido ya no se puede pagar' })
  if (order.payment_state === 'in_review') return { status: 'in_review' }

  if (input.method === 'yape' && order.total_cents > YAPE_MAX_CENTS) {
    throw createError({ statusCode: 409, message: 'Yape acepta pagos de hasta S/ 2,000. Paga este pedido con tarjeta.' })
  }

  const startedAt = order.payment_started_at ? Date.parse(order.payment_started_at) : 0
  if (order.payment_state === 'processing' && Date.now() - startedAt < PAYMENT_LOCK_MS) {
    throw createError({ statusCode: 409, message: 'Ya hay un pago en curso para este pedido. Espera un momento.' })
  }
  if (order.payment_attempts >= MAX_PAYMENT_ATTEMPTS) {
    throw createError({ statusCode: 409, message: 'Superaste el límite de intentos de pago. Escríbenos y te ayudamos.' })
  }

  const soldOut = order.items.find(i => !i.product || i.product.stock < i.quantity)
  if (soldOut) {
    throw createError({ statusCode: 409, message: `Ya no hay stock suficiente${soldOut.product ? ` de ${soldOut.product.name}` : ''}. No se hizo ningún cobro.` })
  }

  // Only one request can move the counter from this value
  const attempt = order.payment_attempts + 1
  const { data: claimed, error: claimError } = await db.from('orders')
    .update({ payment_state: 'processing', payment_attempts: attempt, payment_started_at: new Date().toISOString() })
    .eq('id', order.id)
    .eq('status', 'pending')
    .eq('payment_attempts', order.payment_attempts)
    .select('id')
  if (claimError) throw createError({ statusCode: 503, message: 'Servicio no disponible' })
  if (!claimed.length) throw createError({ statusCode: 409, message: 'Ya hay un pago en curso para este pedido. Espera un momento.' })

  let payment: MercadoPagoOrder
  try {
    payment = await createMercadoPagoOrder(event, orderRequest(order, input), `${order.id}-${attempt}`)
  }
  catch (error) {
    if (error instanceof MercadoPagoError) {
      console.error('[pagos]', error.status, JSON.stringify(error.body))
      await db.from('orders').update({ payment_state: 'rejected' }).eq('id', order.id).eq('payment_attempts', attempt)
      return { status: 'rejected', message: GENERIC_REJECTION }
    }
    // Timeout or 5xx: it may have been charged. The lock stays and the webhook
    // brings the result.
    console.error('[pagos]', error)
    throw createError({ statusCode: 502, message: 'Mercado Pago no respondió. Espera dos minutos antes de intentarlo de nuevo; si el pago se hizo, te avisaremos por correo.' })
  }

  try {
    const outcome = await settlePayment(event, db, order.id, payment)
    if (outcome === 'approved' || outcome === 'in_review') return { status: outcome }
    if (outcome === 'rejected') return { status: 'rejected', message: rejectionMessage(payment) }
  }
  catch (error) {
    // Charged but not saved: the webhook applies it later
    console.error('[pagos] sin registrar', order.id, payment.id, error)
    return { status: 'in_review' }
  }
  // out_of_stock or refunded
  throw createError({ statusCode: 409, message: 'Este pedido ya no se puede completar. Devolvimos el pago a tu medio de pago.' })
})

interface PayableOrder {
  id: string
  email: string
  total_cents: number
  document_type: 'boleta' | 'factura'
  document_number: string | null
}

function orderRequest(order: PayableOrder, input: PaymentInput) {
  const amount = centsToAmount(order.total_cents)
  const dni = order.document_type === 'boleta' && order.document_number
    ? { type: 'DNI', number: order.document_number }
    : undefined

  return {
    type: 'online',
    processing_mode: 'automatic',
    external_reference: order.id,
    total_amount: amount,
    payer: input.method === 'yape'
      ? { email: order.email, identification: dni, phone: { area_code: '51', number: input.phone } }
      : { email: order.email, identification: input.identification ?? dni },
    transactions: {
      payments: [{
        amount,
        payment_method: input.method === 'yape'
          ? { id: 'yape', type: 'debit_card', token: input.token }
          : { id: input.cardBrand, type: input.cardType, token: input.token, installments: input.installments },
      }],
    },
  }
}
