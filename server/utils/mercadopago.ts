import { createHmac, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
import type { MercadoPagoOrder } from '~~/shared/utils/payments'

const API = 'https://api.mercadopago.com'

/** Mercado Pago answered, but refused the request (nothing was charged). */
export class MercadoPagoError extends Error {
  constructor(public status: number, public body: unknown) {
    super(`Mercado Pago respondió ${status}`)
  }
}

async function request<T>(event: H3Event, path: string, init: { method: 'GET' | 'POST', body?: unknown, idempotencyKey?: string }): Promise<T> {
  const { mercadopagoAccessToken } = useRuntimeConfig(event)
  const res = await fetch(`${API}${path}`, {
    method: init.method,
    headers: {
      'Authorization': `Bearer ${mercadopagoAccessToken}`,
      'Content-Type': 'application/json',
      ...(init.idempotencyKey ? { 'X-Idempotency-Key': init.idempotencyKey } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(25_000),
  })
  const body = await res.json().catch(() => null) as { data?: T } | null
  if (res.ok) return body as T
  // A declined payment is a 402 with the failed order inside "data"
  if (res.status === 402 && body?.data) return body.data
  // With a 5xx we cannot know whether it was charged: not a MercadoPagoError
  if (res.status >= 500) throw new Error(`Mercado Pago no disponible (${res.status})`)
  throw new MercadoPagoError(res.status, body)
}

export function createMercadoPagoOrder(event: H3Event, body: unknown, idempotencyKey: string) {
  return request<MercadoPagoOrder>(event, '/v1/orders', { method: 'POST', body, idempotencyKey })
}

export function getMercadoPagoOrder(event: H3Event, id: string) {
  return request<MercadoPagoOrder>(event, `/v1/orders/${encodeURIComponent(id)}`, { method: 'GET' })
}

/** Full refund. The fixed key makes repeated calls harmless. */
export function refundMercadoPagoOrder(event: H3Event, id: string) {
  return request<MercadoPagoOrder>(event, `/v1/orders/${encodeURIComponent(id)}/refund`, { method: 'POST', idempotencyKey: `refund-${id}` })
}

/**
 * Checks the x-signature header of a webhook ("ts=...,v1=..."), an HMAC of the
 * notification id, the request id and the timestamp.
 */
export function isValidWebhookSignature(input: { signature?: string, requestId?: string, dataId: string, secret: string }): boolean {
  const parts = new Map((input.signature ?? '').split(',').map((part) => {
    const [key = '', value = ''] = part.split('=')
    return [key.trim(), value.trim()]
  }))
  const ts = parts.get('ts')
  const received = parts.get('v1')
  if (!ts || !received || !input.secret) return false

  const manifest = `id:${input.dataId.toLowerCase()};${input.requestId ? `request-id:${input.requestId};` : ''}ts:${ts};`
  const expected = Buffer.from(createHmac('sha256', input.secret).update(manifest).digest('hex'))
  const actual = Buffer.from(received)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
