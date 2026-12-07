import { createClient } from '@supabase/supabase-js'
import type { Database } from '~~/shared/types/database'

// Emails "Avísame cuando llegue" alerts whose product is back in stock.
// Cloudflare runs it every 15 minutes (cron in wrangler.jsonc). It does not
// care how the stock came back: edited in the panel, a cancelled order, etc.

const BATCH_SIZE = 50

export default defineTask({
  meta: {
    name: 'stock:notify',
    description: 'Envía los avisos de "Avísame cuando llegue" de productos con stock',
  },
  async run() {
    const config = useRuntimeConfig()
    const supabaseUrl = config.public.supabase.url
    const db = createClient<Database>(supabaseUrl, config.supabase.secretKey || config.supabase.serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })

    const { data: alerts, error } = await db
      .from('stock_alerts')
      .select('id, email, product:products!inner(name, slug, price_cents, images, stock, is_published)')
      .is('notified_at', null)
      .gt('product.stock', 0)
      .eq('product.is_published', true)
      .order('created_at')
      .limit(BATCH_SIZE)

    if (error) {
      console.error('[stock:notify]', error)
      return { result: 'error' }
    }

    const store = storeInfo()
    let sent = 0

    for (const alert of alerts) {
      const product = alert.product
      const image = product.images[0]
      const delivered = await sendEmail(undefined, alert.email, backInStockEmail({
        name: product.name,
        slug: product.slug,
        priceCents: product.price_cents,
        imageUrl: image ? (/^https?:\/\//.test(image) ? image : `${supabaseUrl}/storage/v1/object/public/media/${image}`) : null,
      }, store))

      // Failed sends stay pending and are retried on the next run; test
      // addresses are never emailed, so they are marked as done
      if (delivered || isTestAddress(alert.email)) {
        await db.from('stock_alerts').update({ notified_at: new Date().toISOString() }).eq('id', alert.id)
        if (delivered) sent++
      }
    }

    return { result: `${sent} enviados de ${alerts.length} pendientes` }
  },
})
