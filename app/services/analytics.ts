import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '~~/shared/types/database'

type Client = SupabaseClient<Database>
type Fn = Database['public']['Functions']

export type Kpis = Fn['admin_kpis']['Returns'][number]
export type SalesByDay = Fn['admin_sales_by_day']['Returns']
export type TopProducts = Fn['admin_top_products']['Returns']

export async function getDashboard(client: Client, days = 30) {
  const [kpis, sales, top] = await Promise.all([
    client.rpc('admin_kpis', { days }),
    client.rpc('admin_sales_by_day', { days }),
    client.rpc('admin_top_products', { days, max_rows: 5 }),
  ])

  const error = kpis.error ?? sales.error ?? top.error
  if (error) throw error

  return {
    kpis: (kpis.data?.[0] ?? { revenue_cents: 0, orders_count: 0, avg_ticket_cents: 0, customers_count: 0 }) as Kpis,
    sales: (sales.data ?? []) as SalesByDay,
    top: (top.data ?? []) as TopProducts,
  }
}
