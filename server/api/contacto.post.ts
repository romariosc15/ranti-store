import { serverSupabaseServiceRole } from '#supabase/server'
import { CONTACT_SUBJECTS, contactSchema } from '~~/shared/schemas/contact'
import type { Database } from '~~/shared/types/database'

// Stores a contact form message (managed from the admin panel)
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

  // Honeypot filled in = bot: reply "ok" without storing anything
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

  const email = input.email.toLowerCase()
  const subjectLabel = CONTACT_SUBJECTS.find(s => s.value === input.subject)?.label ?? input.subject
  inBackground(event, async () => {
    if (!(await canEmail(db, 'contact_messages', email))) return
    const store = storeInfo(event)
    await Promise.all([
      sendEmail(event, email, contactReceivedEmail({
        name: input.name,
        subjectLabel,
        message: input.message,
        businessHours: useRuntimeConfig(event).public.businessHours,
      }, store)),
      // Notice for the store: replying to it answers the customer
      sendEmail(event, store.contactEmail, staffContactNotification({
        name: input.name,
        email,
        phone: input.phone || null,
        subjectLabel,
        message: input.message,
      }, store), { replyTo: email }),
    ])
  })

  return { ok: true }
})
