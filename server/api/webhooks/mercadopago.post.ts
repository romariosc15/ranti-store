import { serverSupabaseServiceRole } from '#supabase/server'
import { z } from '~~/shared/schemas/zod'
import type { Database } from '~~/shared/types/database'
import { paymentStateOf, type MercadoPagoOrder } from '~~/shared/utils/payments'

// Mercado Pago calls this whenever an order changes: payments under review that
// get resolved, refunds, and charges whose answer never reached us. The
// notification only says which order changed; its state is read from the API.
export default defineEventHandler(async (event) => {
  const { mercadopagoWebhookSecret } = useRuntimeConfig(event)
  if (!mercadopagoWebhookSecret) throw createError({ statusCode: 503, message: 'Webhook sin configurar' })

  const dataId = String(getQuery(event)['data.id'] ?? '')
  const valid = isValidWebhookSignature({
    signature: getRequestHeader(event, 'x-signature'),
    requestId: getRequestHeader(event, 'x-request-id'),
    dataId,
    secret: mercadopagoWebhookSecret,
  })
  if (!dataId || !valid) throw createError({ statusCode: 401, message: 'Firma no válida' })
  if (getQuery(event).type !== 'order') return { ok: true }

  let payment: MercadoPagoOrder
  try {
    payment = await getMercadoPagoOrder(event, dataId)
  }
  catch (error) {
    // Notifications simulated from the panel use an order that does not exist.
    // Anything else answers 5xx so Mercado Pago tries again.
    if (error instanceof MercadoPagoError && (error.status === 404 || error.status === 400)) return { ok: true }
    throw error
  }

  const orderId = z.uuid().safeParse(payment.external_reference)
  if (!orderId.success) return { ok: true }

  const db = serverSupabaseServiceRole<Database>(event)
  const { data: order, error } = await db.from('orders').select('payment_reference').eq('id', orderId.data).maybeSingle()
  if (error) throw error
  if (!order) return { ok: true } // removed by the nightly demo reset

  // A late rejection of an old attempt must not touch the current one
  const state = paymentStateOf(payment)
  if ((state === 'rejected' || state === 'in_review') && order.payment_reference !== payment.id) return { ok: true }

  await settlePayment(event, db, orderId.data, payment)
  return { ok: true }
})
