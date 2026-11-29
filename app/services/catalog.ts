import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '~~/shared/types/database'

// Capa de servicios: los componentes nunca llaman a Supabase directamente.
// Si en el futuro se migra a otro backend (p. ej. Medusa), solo cambia este archivo.

type Client = SupabaseClient<Database>

export type ProductSummary = Pick<
  Tables<'products'>,
  'id' | 'slug' | 'name' | 'price_cents' | 'compare_at_cents' | 'stock' | 'images'
> & {
  category: Pick<Tables<'categories'>, 'slug' | 'name'> | null
  brand: Pick<Tables<'brands'>, 'slug' | 'name'> | null
}

export type ProductDetail = ProductSummary & Pick<Tables<'products'>, 'description' | 'specs' | 'updated_at'>

const SUMMARY_FIELDS = 'id, slug, name, price_cents, compare_at_cents, stock, images, category:categories(slug, name), brand:brands(slug, name)'

export interface ProductFilters {
  category?: string
  search?: string
  limit?: number
}

export async function listProducts(client: Client, filters: ProductFilters = {}): Promise<ProductSummary[]> {
  let query = client
    .from('products')
    .select(filters.category ? SUMMARY_FIELDS.replace('categories(', 'categories!inner(') : SUMMARY_FIELDS)
    .eq('is_published', true)
    .order('name')

  if (filters.category) query = query.eq('category.slug', filters.category)
  if (filters.search) query = query.ilike('name', `%${filters.search}%`)
  if (filters.limit) query = query.limit(filters.limit)

  const { data, error } = await query
  if (error) throw error
  return data as unknown as ProductSummary[]
}

export async function getProductBySlug(client: Client, slug: string): Promise<ProductDetail | null> {
  const { data, error } = await client
    .from('products')
    .select(`${SUMMARY_FIELDS}, description, specs, updated_at`)
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()

  if (error) throw error
  return data as unknown as ProductDetail | null
}

export async function listCategories(client: Client): Promise<Tables<'categories'>[]> {
  const { data, error } = await client.from('categories').select('*').order('sort_order')
  if (error) throw error
  return data
}

export async function listActiveBanners(client: Client): Promise<Tables<'banners'>[]> {
  const { data, error } = await client.from('banners').select('*').eq('is_active', true).order('sort_order')
  if (error) throw error
  return data
}
