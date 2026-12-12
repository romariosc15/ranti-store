import { z } from './zod'

// The browser never sends card data or amounts: only the single-use token
// Mercado Pago created and which order it pays.

const token = z.string().regex(/^[\w-]{16,128}$/, 'Datos de pago no válidos')

export const yapeFormSchema = z.object({
  phone: z.string().trim().regex(/^\d{9}$/, 'Celular de 9 dígitos'),
  otp: z.string().trim().regex(/^\d{6}$/, 'Código de 6 dígitos'),
})

export const paymentSchema = z.discriminatedUnion('method', [
  z.object({
    method: z.literal('card'),
    orderId: z.uuid(),
    token,
    cardBrand: z.string().regex(/^[a-z_]{2,30}$/),
    cardType: z.enum(['credit_card', 'debit_card', 'prepaid_card']),
    installments: z.number().int().min(1).max(48),
    identification: z.object({
      type: z.string().regex(/^[\w.]{1,20}$/),
      number: z.string().regex(/^[\w-]{1,20}$/),
    }).optional(),
  }),
  z.object({
    method: z.literal('yape'),
    orderId: z.uuid(),
    token,
    phone: yapeFormSchema.shape.phone,
  }),
])

export type PaymentInput = z.output<typeof paymentSchema>

export interface PaymentResult {
  status: 'approved' | 'in_review' | 'rejected'
  /** Why it was rejected, ready to show to the customer */
  message?: string
}
