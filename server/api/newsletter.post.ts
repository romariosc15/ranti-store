import { z } from '~~/shared/schemas/zod'
import { serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/shared/types/database'

const schema = z.object({ email: z.email().max(254) })

// Subscribes an email to the newsletter. If it already existed, replies the same (does not
// reveal which emails are registered).
export default defineEventHandler(async (event) => {
  const parsed = await readValidatedBody(event, body => schema.safeParse(body))
  if (!parsed.success) {
    throw createError({ statusCode: 422, message: 'Ingresa un correo válido' })
  }

  const db = serverSupabaseServiceRole<Database>(event)
  const { error } = await db
    .from('newsletter_subscribers')
    .upsert({ email: parsed.data.email.toLowerCase() }, { onConflict: 'email', ignoreDuplicates: true })

  if (error) {
    console.error('[newsletter]', error)
    throw createError({ statusCode: 500, message: 'No pudimos suscribirte, inténtalo de nuevo' })
  }

  setResponseStatus(event, 201)
  return { ok: true }
})
