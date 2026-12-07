import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '~~/shared/types/database'
import { MAX_IMAGE_BYTES, type ProductRecord } from '~~/shared/schemas/product'
import { LOW_STOCK_THRESHOLD } from './analytics'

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

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
const MAX_IMAGE_SIDE = 1600

export function validateImageFile(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return `${file.name}: usa JPG, PNG, WebP o AVIF`
  if (file.size > MAX_IMAGE_BYTES * 4) return `${file.name}: la imagen pesa más de 20 MB`
  return null
}

/**
 * Shrinks the photo to at most 1600 px and converts it to WebP in the browser
 * (smaller files, same format for the whole catalog). If the browser cannot
 * do it, the original file is uploaded.
 */
async function toWebp(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.85))
    if (blob && blob.type === 'image/webp') return blob
  }
  catch {
    // Fall back to the original file
  }
  return file
}

/** Uploads a photo to Storage and returns its path inside the "media" bucket. */
export async function uploadProductImage(client: Client, file: File, slug: string): Promise<string> {
  const blob = await toWebp(file)
  if (blob.size > MAX_IMAGE_BYTES) throw new Error(`${file.name}: pesa más de 5 MB incluso optimizada`)
  const ext = blob.type === 'image/webp' ? 'webp' : (file.name.split('.').pop()?.toLowerCase() ?? 'jpg')
  const base = slug || 'producto'
  const path = `products/${base}-${crypto.randomUUID().slice(0, 8)}.${ext}`
  const { error } = await client.storage.from('media').upload(path, blob, {
    contentType: blob.type || file.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) {
    throw new Error(/row-level security|unauthorized|403/i.test(error.message)
      ? 'No tienes permiso para subir fotos'
      : `${file.name}: ${error.message}`)
  }
  return path
}

/** Removes product photos from Storage (absolute URLs from elsewhere are skipped). */
export async function removeProductImages(client: Client, paths: string[]) {
  const own = paths.filter(p => p.startsWith('products/'))
  if (!own.length) return
  const { error } = await client.storage.from('media').remove(own)
  if (error) console.warn('[admin-products] could not remove images', error.message)
}
