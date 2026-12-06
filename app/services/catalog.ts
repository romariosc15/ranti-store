import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '~~/shared/types/database'

// Service layer: components never call Supabase directly.
// If the store ever moves to another backend (e.g. Medusa), only this file changes.

type Client = SupabaseClient<Database>

export type ProductSummary = Pick<
  Tables<'products'>,
  'id' | 'slug' | 'name' | 'price_cents' | 'compare_at_cents' | 'stock' | 'images'
> & {
  category: Pick<Tables<'categories'>, 'slug' | 'name'> | null
  brand: Pick<Tables<'brands'>, 'slug' | 'name'> | null
}

export type ProductDetail = ProductSummary & Pick<Tables<'products'>, 'description' | 'specs' | 'updated_at'>

export const SORT_OPTIONS = {
  'relevancia': { label: 'Destacados', column: 'name', ascending: true },
  'precio-asc': { label: 'Precio: menor a mayor', column: 'price_cents', ascending: true },
  'precio-desc': { label: 'Precio: mayor a menor', column: 'price_cents', ascending: false },
  'nombre': { label: 'Nombre (A-Z)', column: 'name', ascending: true },
} as const

export type SortKey = keyof typeof SORT_OPTIONS

export interface ProductFilters {
  category?: string
  brand?: string
  search?: string
  onSale?: boolean
  excludeId?: number
  sort?: SortKey
  limit?: number
}

export async function listProducts(client: Client, filters: ProductFilters = {}): Promise<ProductSummary[]> {
  // "!inner" turns the join into a filter: only products of that category/brand
  const category = filters.category ? 'category:categories!inner(slug, name)' : 'category:categories(slug, name)'
  const brand = filters.brand ? 'brand:brands!inner(slug, name)' : 'brand:brands(slug, name)'
  const sort = SORT_OPTIONS[filters.sort ?? 'relevancia'] ?? SORT_OPTIONS.relevancia

  let query = client
    .from('products')
    .select(`id, slug, name, price_cents, compare_at_cents, stock, images, ${category}, ${brand}`)
    .eq('is_published', true)
    .order(sort.column, { ascending: sort.ascending })

  if (filters.category) query = query.eq('category.slug', filters.category)
  if (filters.brand) query = query.eq('brand.slug', filters.brand)
  if (filters.search) query = query.ilike('name', `%${filters.search}%`)
  if (filters.onSale) query = query.not('compare_at_cents', 'is', null)
  if (filters.excludeId) query = query.neq('id', filters.excludeId)
  if (filters.limit) query = query.limit(filters.limit)

  const { data, error } = await query
  if (error) throw error
  return data as unknown as ProductSummary[]
}

export async function getProductBySlug(client: Client, slug: string): Promise<ProductDetail | null> {
  const { data, error } = await client
    .from('products')
    .select('id, slug, name, price_cents, compare_at_cents, stock, images, description, specs, updated_at, category:categories(slug, name), brand:brands(slug, name)')
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()

  if (error) throw error
  return data as unknown as ProductDetail | null
}

/** Published products with their specs, in the same order as the given ids. */
export async function getProductsByIds(client: Client, ids: number[]): Promise<ProductDetail[]> {
  if (!ids.length) return []
  const { data, error } = await client
    .from('products')
    .select('id, slug, name, price_cents, compare_at_cents, stock, images, description, specs, updated_at, category:categories(slug, name), brand:brands(slug, name)')
    .in('id', ids)
    .eq('is_published', true)

  if (error) throw error
  const byId = new Map((data as unknown as ProductDetail[]).map(p => [p.id, p]))
  return ids.map(id => byId.get(id)).filter((p): p is ProductDetail => Boolean(p))
}

export async function listCategories(client: Client): Promise<Tables<'categories'>[]> {
  const { data, error } = await client.from('categories').select('*').order('sort_order')
  if (error) throw error
  return data
}

export async function listBrands(client: Client): Promise<Tables<'brands'>[]> {
  const { data, error } = await client.from('brands').select('*').order('name')
  if (error) throw error
  return data
}

export async function listActiveBanners(client: Client): Promise<Tables<'banners'>[]> {
  const { data, error } = await client.from('banners').select('*').eq('is_active', true).order('sort_order')
  if (error) throw error
  return data
}
