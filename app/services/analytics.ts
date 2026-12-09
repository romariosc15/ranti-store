import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '~~/shared/types/database'
import { LOW_STOCK_THRESHOLD } from '~~/shared/utils/stock'

type Client = SupabaseClient<Database>
type Fn = Database['public']['Functions']

export type Kpis = Fn['admin_kpis']['Returns'][number]
export type SalesByDay = Fn['admin_sales_by_day']['Returns']
export type TopProducts = Fn['admin_top_products']['Returns']
export type LowStockProduct = Pick<Tables<'products'>, 'id' | 'name' | 'stock'> & {
  /** People waiting with "Avísame cuando llegue" */
  waiting: number
}

export { LOW_STOCK_THRESHOLD }

const EMPTY_KPIS: Kpis = { revenue_cents: 0, orders_count: 0, avg_ticket_cents: 0, customers_count: 0 }

export async function getDashboard(client: Client, days = 30) {
  const [kpis, previous, sales, top] = await Promise.all([
    client.rpc('admin_kpis', { days }),
    client.rpc('admin_kpis_previous', { days }),
    client.rpc('admin_sales_by_day', { days }),
    client.rpc('admin_top_products', { days, max_rows: 5 }),
  ])

  const error = kpis.error ?? previous.error ?? sales.error ?? top.error
  if (error) throw error

  return {
    kpis: (kpis.data?.[0] ?? EMPTY_KPIS) as Kpis,
    previous: (previous.data?.[0] ?? EMPTY_KPIS) as Kpis,
    sales: (sales.data ?? []) as SalesByDay,
    top: (top.data ?? []) as TopProducts,
  }
}

export async function listLowStock(client: Client, limit = 5): Promise<LowStockProduct[]> {
  const { data, error } = await client
    .from('products')
    .select('id, name, stock')
    .eq('is_published', true)
    .lte('stock', LOW_STOCK_THRESHOLD)
    .order('stock')
    .limit(limit)
  if (error) throw error
  const waiting = await countWaitingByProduct(client, data.map(p => p.id))
  return data.map(p => ({ ...p, waiting: waiting[p.id] ?? 0 }))
}

/** Published products that are low or sold out (sidebar badge). */
export async function countLowStock(client: Client): Promise<{ low: number, out: number }> {
  const published = () => client.from('products').select('id', { count: 'exact', head: true }).eq('is_published', true)
  const [low, out] = await Promise.all([
    published().lte('stock', LOW_STOCK_THRESHOLD),
    published().eq('stock', 0),
  ])
  const error = low.error ?? out.error
  if (error) throw error
  return { low: low.count ?? 0, out: out.count ?? 0 }
}

/** People waiting with "Avísame cuando llegue", by product id. */
export async function countWaitingByProduct(client: Client, productIds: number[]): Promise<Record<number, number>> {
  if (!productIds.length) return {}
  const { data, error } = await client
    .from('stock_alerts')
    .select('product_id')
    .in('product_id', productIds)
    .is('notified_at', null)
  if (error) throw error
  const waiting: Record<number, number> = {}
  for (const { product_id } of data) waiting[product_id] = (waiting[product_id] ?? 0) + 1
  return waiting
}
