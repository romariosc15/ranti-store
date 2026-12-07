import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '~~/shared/types/database'
import type { OrderStatus } from '~~/shared/utils/orders'

type Client = SupabaseClient<Database>

export type OrderRow = Pick<
  Tables<'orders'>,
  'id' | 'number' | 'email' | 'customer_name' | 'status' | 'document_type' | 'total_cents' | 'shipping_address' | 'created_at'
>

export type OrderDetail = Tables<'orders'> & {
  items: Pick<Tables<'order_items'>, 'id' | 'product_id' | 'product_name' | 'unit_price_cents' | 'quantity'>[]
}

export interface OrderFilters {
  status?: OrderStatus
  search?: string
  page?: number
  pageSize?: number
}

export const ORDERS_PAGE_SIZE = 15

export async function listOrders(client: Client, filters: OrderFilters = {}) {
  const pageSize = filters.pageSize ?? ORDERS_PAGE_SIZE
  const page = Math.max(1, filters.page ?? 1)
  const from = (page - 1) * pageSize

  let query = client
    .from('orders')
    .select('id, number, email, customer_name, status, document_type, total_cents, shipping_address, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, from + pageSize - 1)

  if (filters.status) query = query.eq('status', filters.status)

  const search = filters.search?.trim()
  if (search) {
    const number = Number(search.replace(/^#/, ''))
    if (Number.isInteger(number) && number > 0) {
      query = query.eq('number', number)
    }
    else {
      // Commas and parentheses would break the "or" filter syntax
      const term = search.replace(/[,()]/g, ' ')
      query = query.or(`customer_name.ilike.%${term}%,email.ilike.%${term}%`)
    }
  }

  const { data, error, count } = await query
  if (error) throw error
  return { orders: data as OrderRow[], total: count ?? 0 }
}

export async function getOrderByNumber(client: Client, number: number): Promise<OrderDetail | null> {
  const { data, error } = await client
    .from('orders')
    .select('*, items:order_items(id, product_id, product_name, unit_price_cents, quantity)')
    .eq('number', number)
    .maybeSingle()

  if (error) throw error
  return data as unknown as OrderDetail | null
}

/** Orders waiting for payment confirmation or shipping (sidebar badge). */
export async function countOpenOrders(client: Client): Promise<number> {
  const { count, error } = await client
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .in('status', ['pending', 'paid'])
  if (error) throw error
  return count ?? 0
}

export async function listRecentOrders(client: Client, limit = 5): Promise<OrderRow[]> {
  const { orders } = await listOrders(client, { pageSize: limit })
  return orders
}

/**
 * Changes the status of an order. The database validates the transition and
 * moves the stock; RLS only lets "admin" update, so a read-only account gets
 * no row back and this throws.
 */
export async function updateOrderStatus(client: Client, id: string, status: OrderStatus) {
  const { data, error } = await client
    .from('orders')
    .update({ status })
    .eq('id', id)
    .select('id')

  if (error) throw error
  if (!data?.length) throw new Error('No tienes permiso para modificar pedidos')
}
