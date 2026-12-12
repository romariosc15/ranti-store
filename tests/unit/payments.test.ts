import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { isValidWebhookSignature } from '../../server/utils/mercadopago'
import { paymentSchema } from '../../shared/schemas/payment'
import { centsToAmount, GENERIC_REJECTION, paymentStateOf, rejectionMessage } from '../../shared/utils/payments'

describe('paymentStateOf', () => {
  it.each([
    ['processed', 'approved'],
    ['processing', 'in_review'],
    ['action_required', 'in_review'],
    ['failed', 'rejected'],
    ['canceled', 'rejected'],
    ['refunded', 'refunded'],
  ])('%s → %s', (status, expected) => {
    expect(paymentStateOf({ status })).toBe(expected)
  })
})

describe('rejectionMessage', () => {
  const failed = (detail: string) => ({ id: 'ORD1', status: 'failed', status_detail: 'failed', transactions: { payments: [{ status_detail: detail }] } })

  it('explains the reason of the last payment', () => {
    expect(rejectionMessage(failed('insufficient_amount'))).toContain('saldo suficiente')
  })
  it('falls back to a generic message', () => {
    expect(rejectionMessage(failed('something_new'))).toBe(GENERIC_REJECTION)
  })
})

describe('centsToAmount', () => {
  it('always uses two decimals', () => {
    expect(centsToAmount(15050)).toBe('150.50')
    expect(centsToAmount(500)).toBe('5.00')
    expect(centsToAmount(123456789)).toBe('1234567.89')
  })
})

describe('paymentSchema', () => {
  const orderId = '3cd43d3d-4b54-436c-8351-8cd8b94222d8'
  const token = '62b2fe3e3e7ad7990594c560593e2ec7'

  it('accepts a Yape payment', () => {
    expect(paymentSchema.safeParse({ method: 'yape', orderId, token, phone: '987654321' }).success).toBe(true)
  })
  it('drops an amount sent by the browser', () => {
    const parsed = paymentSchema.parse({ method: 'card', orderId, token, cardBrand: 'visa', cardType: 'credit_card', installments: 1, amount: 1 })
    expect(parsed).not.toHaveProperty('amount')
  })
  it('rejects a card number instead of a token', () => {
    expect(paymentSchema.safeParse({ method: 'card', orderId, token: '5031 7557 3453 0604', cardBrand: 'visa', cardType: 'credit_card', installments: 1 }).success).toBe(false)
  })
})

describe('isValidWebhookSignature', () => {
  const secret = 'test-secret'
  const dataId = 'ORD01M28P44G5FG8RJPM579EH56FV'
  const v1 = createHmac('sha256', secret).update(`id:${dataId.toLowerCase()};request-id:req-1;ts:1742505638683;`).digest('hex')
  const input = { signature: `ts=1742505638683,v1=${v1}`, requestId: 'req-1', dataId, secret }

  it('accepts a genuine notification', () => {
    expect(isValidWebhookSignature(input)).toBe(true)
  })
  it('rejects anything altered or unsigned', () => {
    expect(isValidWebhookSignature({ ...input, dataId: 'ORD02' })).toBe(false)
    expect(isValidWebhookSignature({ ...input, secret: 'other' })).toBe(false)
    expect(isValidWebhookSignature({ ...input, secret: '' })).toBe(false)
    expect(isValidWebhookSignature({ ...input, signature: undefined })).toBe(false)
    expect(isValidWebhookSignature({ ...input, signature: 'ts=1,v1=abc' })).toBe(false)
  })
})
