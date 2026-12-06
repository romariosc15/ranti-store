import { serverSupabaseClient } from '#supabase/server'
import type { Database } from '~~/shared/types/database'

// Dynamic sitemap URLs: one per published product and per category
export default defineSitemapEventHandler(async (event) => {
  const client = await serverSupabaseClient<Database>(event)

  const [products, categories] = await Promise.all([
    client.from('products').select('slug, updated_at').eq('is_published', true),
    client.from('categories').select('slug'),
  ])

  return [
    ...(products.data ?? []).map(p => ({
      loc: `/productos/${p.slug}`,
      lastmod: p.updated_at,
    })),
    ...(categories.data ?? []).map(c => ({
      loc: `/productos?categoria=${c.slug}`,
    })),
  ]
})
