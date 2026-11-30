import { serverSupabaseServiceRole } from '#supabase/server'
import { complaintSchema, type ComplaintResult } from '~~/shared/schemas/complaint'
import type { Database } from '~~/shared/types/database'

// Registra una hoja del Libro de Reclamaciones y devuelve su número correlativo
export default defineEventHandler(async (event): Promise<ComplaintResult> => {
  const parsed = await readValidatedBody(event, body => complaintSchema.safeParse(body))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      message: 'Revisa los datos de la hoja de reclamación',
      data: { issues: parsed.error.issues.map(i => ({ path: i.path.join('.'), message: i.message })) },
    })
  }

  const input = parsed.data
  if (input.website) {
    throw createError({ statusCode: 422, message: 'Revisa los datos de la hoja de reclamación' })
  }

  const db = serverSupabaseServiceRole<Database>(event)
  const { data, error } = await db
    .from('complaints')
    .insert({
      consumer_name: input.consumerName,
      document_type: input.documentType,
      document_number: input.documentNumber,
      address: input.address,
      phone: input.phone || null,
      email: input.email.toLowerCase(),
      guardian_name: input.isMinor ? (input.guardianName ?? null) : null,
      item_type: input.itemType,
      item_description: input.itemDescription,
      order_reference: input.orderReference || null,
      claimed_amount_cents: input.claimedAmount != null ? Math.round(input.claimedAmount * 100) : null,
      claim_type: input.claimType,
      detail: input.detail,
      consumer_request: input.consumerRequest,
    })
    .select('code, created_at')
    .single()

  if (error || !data) {
    console.error('[reclamaciones]', error)
    throw createError({ statusCode: 500, message: 'No pudimos registrar tu reclamo, inténtalo de nuevo' })
  }

  setResponseStatus(event, 201)
  return { code: data.code, createdAt: data.created_at }
})
