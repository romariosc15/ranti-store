import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '~~/shared/types/database'
import type { BannerRecord, FaqRecord } from '~~/shared/schemas/content'
import { removeMediaImages } from './media'

type Client = SupabaseClient<Database>
type Table = 'banners' | 'faqs'

export type BannerRow = Tables<'banners'>
export type FaqRow = Tables<'faqs'>

/** RLS only lets "admin" write: a read-only account gets no row back. */
const noPermission = () => new Error('No tienes permiso para modificar el contenido')

function check(result: { data: unknown[] | null, error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message)
  if (!result.data?.length) throw noPermission()
}

async function nextSortOrder(client: Client, table: Table): Promise<number> {
  const { data, error } = await client.from(table).select('sort_order').order('sort_order', { ascending: false }).limit(1)
  if (error) throw error
  return (data[0]?.sort_order ?? 0) + 1
}

/** Saves new positions after moving an item up or down. */
export async function saveOrder(client: Client, table: Table, updates: { id: number, sort_order: number }[]) {
  const results = await Promise.all(updates.map(u =>
    client.from(table).update({ sort_order: u.sort_order }).eq('id', u.id).select('id'),
  ))
  results.forEach(check)
}

export async function setActive(client: Client, table: Table, id: number, value: boolean) {
  check(table === 'banners'
    ? await client.from('banners').update({ is_active: value }).eq('id', id).select('id')
    : await client.from('faqs').update({ is_published: value }).eq('id', id).select('id'))
}

// --- Banners --------------------------------------------------------------
export async function listAllBanners(client: Client): Promise<BannerRow[]> {
  const { data, error } = await client.from('banners').select('*').order('sort_order').order('id')
  if (error) throw error
  return data
}

export async function createBanner(client: Client, record: BannerRecord) {
  const sort_order = await nextSortOrder(client, 'banners')
  check(await client.from('banners').insert({ ...record, sort_order }).select('id'))
}

export async function updateBanner(client: Client, id: number, record: BannerRecord) {
  check(await client.from('banners').update(record).eq('id', id).select('id'))
}

export async function deleteBanner(client: Client, banner: Pick<BannerRow, 'id' | 'image_url'>) {
  check(await client.from('banners').delete().eq('id', banner.id).select('id'))
  await removeMediaImages(client, [banner.image_url], 'banners')
}

// --- FAQs -----------------------------------------------------------------
export async function listAllFaqs(client: Client): Promise<FaqRow[]> {
  const { data, error } = await client.from('faqs').select('*').order('sort_order').order('id')
  if (error) throw error
  return data
}

export async function createFaq(client: Client, record: FaqRecord) {
  const sort_order = await nextSortOrder(client, 'faqs')
  check(await client.from('faqs').insert({ ...record, sort_order }).select('id'))
}

export async function updateFaq(client: Client, id: number, record: FaqRecord) {
  check(await client.from('faqs').update(record).eq('id', id).select('id'))
}

export async function deleteFaq(client: Client, id: number) {
  check(await client.from('faqs').delete().eq('id', id).select('id'))
}
