import { serverSupabaseServiceRole } from '#supabase/server'
import { STOCK_ALERTS_PER_HOUR, stockAlertSchema } from '~~/shared/schemas/stock-alert'
import type { Database } from '~~/shared/types/database'

// "Avísame cuando llegue": saves an email to notify once the product is back
// in stock. The email itself is sent by the scheduled task server/tasks/stock/notify.ts
export default defineEventHandler(async (event) => {
  const parsed = await readValidatedBody(event, body => stockAlertSchema.safeParse(body))
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      message: 'Revisa tu correo',
      data: { issues: parsed.error.issues.map(i => ({ path: i.path.join('.'), message: i.message })) },
    })
  }

  const input = parsed.data
  setResponseStatus(event, 201)

  // Honeypot filled in = bot: reply "ok" without storing anything
  if (input.website) return { ok: true }

  const db = serverSupabaseServiceRole<Database>(event)
  const email = input.email.toLowerCase()

  const { data: product, error: productError } = await db
    .from('products')
    .select('id, stock')
    .eq('id', input.productId)
    .eq('is_published', true)
    .maybeSingle()

  if (productError) throw createError({ statusCode: 503, message: 'Servicio no disponible' })
  if (!product) throw createError({ statusCode: 404, message: 'Producto no encontrado' })
  if (product.stock > 0) throw createError({ statusCode: 409, message: 'Este producto ya tiene stock: puedes comprarlo ahora' })

  // Anti-spam: anyone can type someone else's address
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count } = await db
    .from('stock_alerts')
    .select('id', { count: 'exact', head: true })
    .eq('email', email)
    .gte('created_at', since)

  if ((count ?? 0) >= STOCK_ALERTS_PER_HOUR) {
    throw createError({ statusCode: 429, message: 'Demasiadas solicitudes con este correo. Inténtalo más tarde.' })
  }

  // Signing up again (even after being notified) re-arms the alert
  const { error } = await db
    .from('stock_alerts')
    .upsert(
      { product_id: product.id, email, created_at: new Date().toISOString(), notified_at: null },
      { onConflict: 'product_id,email' },
    )

  if (error) {
    console.error('[avisame]', error)
    throw createError({ statusCode: 500, message: 'No pudimos guardar tu aviso, inténtalo de nuevo' })
  }

  return { ok: true }
})
