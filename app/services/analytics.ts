import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '~~/shared/types/database'

type Client = SupabaseClient<Database>
type Fn = Database['public']['Functions']

export type Kpis = Fn['admin_kpis']['Returns'][number]
export type SalesByDay = Fn['admin_sales_by_day']['Returns']
export type TopProducts = Fn['admin_top_products']['Returns']
export type LowStockProduct = Pick<Tables<'products'>, 'id' | 'name' | 'stock'>

/** Products at or below this stock show up in the dashboard alert. */
export const LOW_STOCK_THRESHOLD = 5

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
  return data
}
