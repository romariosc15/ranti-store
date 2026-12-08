import { serverSupabaseClient, serverSupabaseUser } from '#supabase/server'
import { complaintResponseSchema } from '~~/shared/schemas/complaint'
import type { Database } from '~~/shared/types/database'

// Answers a Libro de Reclamaciones entry: saves the response and emails it
// to the consumer. Runs with the admin's own session, so the database RLS
// (admin only) decides who may answer; the role check here just gives a
// clear error.
export default defineEventHandler(async (event) => {
  const user = await serverSupabaseUser(event).catch(() => null)
  if (!user) throw createError({ statusCode: 401, message: 'Inicia sesión para continuar' })

  const db = await serverSupabaseClient<Database>(event)
  const { data: profile } = await db.from('profiles').select('role').eq('id', user.sub).maybeSingle()
  if (profile?.role !== 'admin') {
    throw createError({ statusCode: 403, message: 'La cuenta demo no puede responder reclamos' })
  }

  const parsed = await readValidatedBody(event, body => complaintResponseSchema.safeParse(body))
  if (!parsed.success) {
    throw createError({ statusCode: 422, message: parsed.error.issues[0]?.message ?? 'Respuesta no válida' })
  }

  const code = getRouterParam(event, 'code')?.toUpperCase() ?? ''
  const respondedAt = new Date().toISOString()

  // Only once: an answer that was already sent cannot be rewritten
  const { data: complaint, error } = await db
    .from('complaints')
    .update({ status: 'respondido', provider_response: parsed.data.response, responded_at: respondedAt })
    .eq('code', code)
    .neq('status', 'respondido')
    .select('code, created_at, consumer_name, email, claim_type, detail, consumer_request')
    .maybeSingle()

  if (error) {
    console.error('[reclamos/respuesta]', error)
    throw createError({ statusCode: 500, message: 'No se pudo guardar la respuesta' })
  }
  if (!complaint) throw createError({ statusCode: 409, message: 'Este reclamo no existe o ya fue respondido' })

  const store = storeInfo(event)
  const emailed = await sendEmail(event, complaint.email, complaintResponseEmail({
    code: complaint.code,
    createdAt: complaint.created_at,
    respondedAt,
    consumerName: complaint.consumer_name,
    claimType: complaint.claim_type,
    detail: complaint.detail,
    consumerRequest: complaint.consumer_request,
    response: parsed.data.response,
  }, store), { replyTo: store.contactEmail })

  return { emailed }
})
