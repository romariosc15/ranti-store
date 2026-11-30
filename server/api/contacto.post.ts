import { serverSupabaseServiceRole } from '#supabase/server'
import { contactSchema } from '~~/shared/schemas/contact'
import type { Database } from '~~/shared/types/database'

// Guarda un mensaje del formulario de contacto (se gestiona desde el panel)
export default defineEventHandler(async (event) => {
  const parsed = await readValidatedBody(event, body => contactSchema.safeParse(body))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      message: 'Revisa los datos del formulario',
      data: { issues: parsed.error.issues.map(i => ({ path: i.path.join('.'), message: i.message })) },
    })
  }

  const input = parsed.data
  setResponseStatus(event, 201)

  // Campo trampa lleno = bot: respondemos "ok" sin guardar nada
  if (input.website) return { ok: true }

  const db = serverSupabaseServiceRole<Database>(event)
  const { error } = await db.from('contact_messages').insert({
    name: input.name,
    email: input.email.toLowerCase(),
    phone: input.phone || null,
    subject: input.subject,
    message: input.message,
  })

  if (error) {
    console.error('[contacto]', error)
    throw createError({ statusCode: 500, message: 'No pudimos enviar tu mensaje, inténtalo de nuevo' })
  }

  return { ok: true }
})
