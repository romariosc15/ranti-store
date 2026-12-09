import { z } from './zod'
import { isValidDNI, isValidRUC } from '../utils/peru'

// Complaint sheet for the virtual Libro de Reclamaciones (Peru)

export const DOCUMENT_TYPES = [
  { value: 'DNI', label: 'DNI' },
  { value: 'CE', label: 'Carné de extranjería' },
  { value: 'PASAPORTE', label: 'Pasaporte' },
  { value: 'RUC', label: 'RUC' },
] as const

export const complaintSchema = z
  .object({
    // 1. Consumer
    consumerName: z.string().trim().min(3, 'Ingresa tu nombre completo').max(150),
    documentType: z.enum(['DNI', 'CE', 'PASAPORTE', 'RUC']),
    documentNumber: z.string().trim().min(6, 'Ingresa tu número de documento').max(20),
    address: z.string().trim().min(5, 'Ingresa tu domicilio').max(250),
    phone: z.string().trim().regex(/^9\d{8}$/, 'Celular de 9 dígitos que empiece con 9').optional().or(z.literal('')),
    email: z.email('Ingresa un correo válido').max(254),
    isMinor: z.boolean().default(false),
    guardianName: z.string().trim().max(150).optional(),
    // 2. Purchased product or service
    itemType: z.enum(['producto', 'servicio']),
    itemDescription: z.string().trim().min(3, 'Describe el producto o servicio').max(300),
    orderReference: z.string().trim().max(40).optional(),
    claimedAmount: z.number().min(0, 'Monto no válido').max(1_000_000).optional(),
    // 3. Details
    claimType: z.enum(['reclamo', 'queja']),
    detail: z.string().trim().min(20, 'Detalla lo ocurrido (mínimo 20 caracteres)').max(3000),
    consumerRequest: z.string().trim().min(10, 'Indica qué solicitas (mínimo 10 caracteres)').max(1500),
    acceptTerms: z.boolean().refine(v => v, 'Debes confirmar que la información es verdadera'),
    website: z.string().max(0).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.documentType === 'DNI' && !isValidDNI(data.documentNumber)) {
      ctx.addIssue({ code: 'custom', path: ['documentNumber'], message: 'DNI de 8 dígitos' })
    }
    if (data.documentType === 'RUC' && !isValidRUC(data.documentNumber)) {
      ctx.addIssue({ code: 'custom', path: ['documentNumber'], message: 'RUC no válido' })
    }
    if (data.isMinor && (!data.guardianName || data.guardianName.length < 3)) {
      ctx.addIssue({ code: 'custom', path: ['guardianName'], message: 'Ingresa el nombre del padre, madre o apoderado' })
    }
  })

export type ComplaintInput = z.input<typeof complaintSchema>

export interface ComplaintResult {
  code: string
  createdAt: string
}

export { COMPLAINT_RESPONSE_DAYS } from '../utils/inbox'

/** Seller's answer, sent to the consumer by email (admin panel). */
export const complaintResponseSchema = z.object({
  response: z.string().trim().min(20, 'Escribe una respuesta completa (mínimo 20 caracteres)').max(4000),
})
