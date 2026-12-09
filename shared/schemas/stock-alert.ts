import { z } from './zod'

// "Avísame cuando llegue" (back-in-stock alert)
export const stockAlertSchema = z.object({
  productId: z.number().int().positive(),
  email: z.email('Ingresa un correo válido').max(254),
  // Honeypot field for bots: humans neither see nor fill it in
  website: z.string().max(0).optional(),
})

export type StockAlertInput = z.input<typeof stockAlertSchema>

/** Most alerts one address can create per hour (anti-spam). */
export const STOCK_ALERTS_PER_HOUR = 5
