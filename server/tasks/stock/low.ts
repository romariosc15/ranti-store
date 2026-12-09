import { createClient } from '@supabase/supabase-js'
import type { Database } from '~~/shared/types/database'

// Emails the store when published products drop to LOW_STOCK_THRESHOLD units
// or fewer. One email per run lists every new case, and each product is
// reported once until it is restocked above the threshold. Cloudflare runs it
// every 15 minutes (cron in wrangler.jsonc), so it catches sales, cancellations
// and edits in the panel alike.

export default defineTask({
  meta: {
    name: 'stock:low',
    description: 'Avisa por correo a la tienda de los productos con stock bajo',
  },
  async run() {
    const config = useRuntimeConfig()
    const db = createClient<Database>(config.public.supabase.url, config.supabase.secretKey || config.supabase.serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })

    const [low, reported] = await Promise.all([
      db.from('products').select('id, name, stock').eq('is_published', true).lte('stock', LOW_STOCK_THRESHOLD).order('stock'),
      db.from('low_stock_notices').select('product_id'),
    ])
    if (low.error || reported.error) {
      console.error('[stock:low]', low.error ?? reported.error)
      return { result: 'error' }
    }

    const { toReport, recovered } = lowStockChanges(low.data.map(p => p.id), reported.data.map(n => n.product_id))

    // Restocked (or unpublished): forget them so the next drop is reported again
    if (recovered.length) {
      await db.from('low_stock_notices').delete().in('product_id', recovered)
    }
    if (!toReport.length) return { result: 'Sin productos nuevos con stock bajo' }

    const { data: alerts } = await db
      .from('stock_alerts')
      .select('product_id')
      .in('product_id', toReport)
      .is('notified_at', null)
    const waiting = new Map<number, number>()
    for (const alert of alerts ?? []) waiting.set(alert.product_id, (waiting.get(alert.product_id) ?? 0) + 1)

    const items = low.data
      .filter(p => toReport.includes(p.id))
      .map(p => ({ ...p, waiting: waiting.get(p.id) ?? 0 }))

    const store = storeInfo()
    const delivered = await sendEmail(undefined, store.contactEmail, staffLowStockNotification(items, LOW_STOCK_THRESHOLD, store))

    // Without the email they stay unreported and the next run tries again
    if (!delivered) return { result: `${items.length} productos sin avisar` }

    await db.from('low_stock_notices').upsert(toReport.map(id => ({ product_id: id })))
    return { result: `Aviso enviado: ${items.length} productos` }
  },
})
