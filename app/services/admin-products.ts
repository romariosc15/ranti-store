import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '~~/shared/types/database'
import type { ProductRecord } from '~~/shared/schemas/product'
import { LOW_STOCK_THRESHOLD } from '~~/shared/utils/stock'
import { removeMediaImages, uploadMediaImage } from './media'

type Client = SupabaseClient<Database>

export type AdminProductRow = Pick<
  Tables<'products'>,
  'id' | 'name' | 'slug' | 'price_cents' | 'compare_at_cents' | 'stock' | 'images' | 'is_published' | 'category_id' | 'updated_at'
>

export interface AdminProductFilters {
  search?: string
  categoryId?: number
  stock?: 'out' | 'low'
  status?: 'published' | 'draft'
  page?: number
  pageSize?: number
}

export const PRODUCTS_PAGE_SIZE = 15

export async function listAdminProducts(client: Client, filters: AdminProductFilters = {}) {
  const pageSize = filters.pageSize ?? PRODUCTS_PAGE_SIZE
  const page = Math.max(1, filters.page ?? 1)
  const from = (page - 1) * pageSize

  let query = client
    .from('products')
    .select('id, name, slug, price_cents, compare_at_cents, stock, images, is_published, category_id, updated_at', { count: 'exact' })
    .order('updated_at', { ascending: false })
    .range(from, from + pageSize - 1)

  if (filters.categoryId) query = query.eq('category_id', filters.categoryId)
  if (filters.status) query = query.eq('is_published', filters.status === 'published')
  if (filters.stock === 'out') query = query.eq('stock', 0)
  if (filters.stock === 'low') query = query.gt('stock', 0).lte('stock', LOW_STOCK_THRESHOLD)

  const search = filters.search?.trim()
  if (search) {
    const term = search.replace(/[,()%]/g, ' ')
    query = query.or(`name.ilike.%${term}%,slug.ilike.%${term}%`)
  }

  const { data, error, count } = await query
  if (error) throw error
  return { products: data as AdminProductRow[], total: count ?? 0 }
}

export async function getAdminProduct(client: Client, id: number) {
  const { data, error } = await client.from('products').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

/** Translates database errors into messages for the form. */
function productError(error: { code?: string, message: string }): Error {
  if (error.code === '23505') return new Error('Ya existe un producto con esa URL (slug)')
  if (error.code === '42501') return new Error('No tienes permiso para modificar productos')
  return new Error(error.message)
}

/** RLS only lets "admin" write: a read-only account gets no row back. */
const noPermission = () => new Error('No tienes permiso para modificar productos')

export async function createProduct(client: Client, record: ProductRecord): Promise<number> {
  const { data, error } = await client.from('products').insert(record).select('id').maybeSingle()
  if (error) throw productError(error)
  if (!data) throw noPermission()
  return data.id
}

export async function updateProduct(client: Client, id: number, record: ProductRecord) {
  const { data, error } = await client.from('products').update(record).eq('id', id).select('id')
  if (error) throw productError(error)
  if (!data?.length) throw noPermission()
}

export async function setProductPublished(client: Client, id: number, isPublished: boolean) {
  const { data, error } = await client.from('products').update({ is_published: isPublished }).eq('id', id).select('id')
  if (error) throw productError(error)
  if (!data?.length) throw noPermission()
}

/**
 * Deletes the product and its photos. Past orders keep the name and price
 * (order_items stores a copy and its product_id becomes null).
 */
export async function deleteProduct(client: Client, id: number, images: string[]) {
  const { data, error } = await client.from('products').delete().eq('id', id).select('id')
  if (error) throw productError(error)
  if (!data?.length) throw noPermission()
  await removeProductImages(client, images)
}

/** Uploads a product photo (max 1600 px, WebP) to media/products/. */
export function uploadProductImage(client: Client, file: File, slug: string): Promise<string> {
  return uploadMediaImage(client, file, 'products', slug || 'producto')
}

export function removeProductImages(client: Client, paths: string[]) {
  return removeMediaImages(client, paths, 'products')
}
