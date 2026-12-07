import { describe, expect, it } from 'vitest'
import { stockAlertSchema } from '../../shared/schemas/stock-alert'

describe('stockAlertSchema', () => {
  it('accepts a product and an email', () => {
    expect(stockAlertSchema.safeParse({ productId: 7, email: 'ana@correo.pe', website: '' }).success).toBe(true)
  })

  it('rejects an invalid email or product', () => {
    expect(stockAlertSchema.safeParse({ productId: 7, email: 'ana' }).success).toBe(false)
    expect(stockAlertSchema.safeParse({ productId: 0, email: 'ana@correo.pe' }).success).toBe(false)
  })

  it('rejects a filled-in honeypot field (bots)', () => {
    expect(stockAlertSchema.safeParse({ productId: 7, email: 'ana@correo.pe', website: 'http://spam' }).success).toBe(false)
  })
})
