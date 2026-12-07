import { serverSupabaseServiceRole } from '#supabase/server'
import { COMPLAINT_RESPONSE_DAYS, complaintSchema, type ComplaintResult } from '~~/shared/schemas/complaint'
import type { Database } from '~~/shared/types/database'

// Registers a complaint sheet and returns its sequential number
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

  // The consumer must receive a copy of the complaint sheet
  const email = input.email.toLowerCase()
  inBackground(event, async () => {
    if (!(await canEmail(db, 'complaints', email))) return
    const store = storeInfo(event)
    await sendEmail(event, store.contactEmail, staffComplaintNotification({
      code: data.code,
      claimType: input.claimType,
      consumerName: input.consumerName,
      email,
      itemDescription: input.itemDescription,
      detail: input.detail,
      responseDays: COMPLAINT_RESPONSE_DAYS,
    }, store), { replyTo: email })
    await sendEmail(event, email, complaintCopyEmail({
      code: data.code,
      createdAt: data.created_at,
      consumerName: input.consumerName,
      documentType: input.documentType,
      documentNumber: input.documentNumber,
      address: input.address,
      phone: input.phone || null,
      email,
      guardianName: input.isMinor ? (input.guardianName ?? null) : null,
      itemType: input.itemType,
      itemDescription: input.itemDescription,
      orderReference: input.orderReference || null,
      claimedAmountCents: input.claimedAmount != null ? Math.round(input.claimedAmount * 100) : null,
      claimType: input.claimType,
      detail: input.detail,
      consumerRequest: input.consumerRequest,
      responseDays: COMPLAINT_RESPONSE_DAYS,
    }, storeInfo(event)))
  })

  setResponseStatus(event, 201)
  return { code: data.code, createdAt: data.created_at }
})
