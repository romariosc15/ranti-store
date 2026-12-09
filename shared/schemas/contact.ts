import { z } from './zod'

export const CONTACT_SUBJECTS = [
  { value: 'ventas', label: 'Consulta de ventas' },
  { value: 'pedido', label: 'Estado de mi pedido' },
  { value: 'garantia', label: 'Garantía o soporte técnico' },
  { value: 'otro', label: 'Otro' },
] as const

export const contactSchema = z.object({
  name: z.string().trim().min(3, 'Ingresa tu nombre').max(120),
  email: z.email('Ingresa un correo válido').max(254),
  phone: z.string().trim().regex(/^9\d{8}$/, 'Celular de 9 dígitos que empiece con 9').optional().or(z.literal('')),
  subject: z.enum(['ventas', 'pedido', 'garantia', 'otro'], 'Elige un asunto'),
  message: z.string().trim().min(10, 'Cuéntanos un poco más (mínimo 10 caracteres)').max(2000),
  acceptPrivacy: z.boolean().refine(v => v, 'Debes aceptar la política de privacidad'),
  // Honeypot field for bots: humans neither see nor fill it in
  website: z.string().max(0).optional(),
})

export type ContactInput = z.input<typeof contactSchema>
