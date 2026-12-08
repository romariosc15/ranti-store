import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Tables } from '~~/shared/types/database'
import {
  cleanSearch,
  complaintDeadline,
  type ComplaintStatus,
  type MessageStatus,
} from '~~/shared/utils/inbox'

type Client = SupabaseClient<Database>

export type MessageRow = Tables<'contact_messages'>
export type ComplaintRow = Tables<'complaints'>

export const INBOX_PAGE_SIZE = 15

const range = (page = 1, size = INBOX_PAGE_SIZE) => {
  const from = (Math.max(1, page) - 1) * size
  return [from, from + size - 1] as const
}

/** RLS only lets "admin" write: a read-only account gets no row back. */
const noPermission = () => new Error('No tienes permiso para modificar este registro')

// --- Contact messages -----------------------------------------------------
export interface MessageFilters {
  status?: MessageStatus
  subject?: MessageRow['subject']
  search?: string
  page?: number
}

export async function listMessages(client: Client, filters: MessageFilters = {}) {
  let query = client
    .from('contact_messages')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(...range(filters.page))

  if (filters.status) query = query.eq('status', filters.status)
  if (filters.subject) query = query.eq('subject', filters.subject)
  const term = cleanSearch(filters.search)
  if (term) query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,message.ilike.%${term}%`)

  const { data, error, count } = await query
  if (error) throw error
  return { messages: data, total: count ?? 0 }
}

export async function getMessage(client: Client, id: number) {
  const { data, error } = await client.from('contact_messages').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function setMessageStatus(client: Client, id: number, status: MessageStatus) {
  const { data, error } = await client.from('contact_messages').update({ status }).eq('id', id).select('id')
  if (error) throw error
  if (!data?.length) throw noPermission()
}

// --- Complaints -----------------------------------------------------------
export interface ComplaintFilters {
  status?: ComplaintStatus | 'vencidos'
  claimType?: 'reclamo' | 'queja'
  search?: string
  page?: number
}

export async function listComplaints(client: Client, filters: ComplaintFilters = {}) {
  let query = client
    .from('complaints')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(...range(filters.page))

  if (filters.status === 'vencidos') {
    // Open complaints registered before the date whose deadline already passed
    query = query.neq('status', 'respondido').lt('created_at', complaintCutoff())
  }
  else if (filters.status) {
    query = query.eq('status', filters.status)
  }
  if (filters.claimType) query = query.eq('claim_type', filters.claimType)

  const term = cleanSearch(filters.search)
  if (term) {
    const code = term.toUpperCase().match(/^(?:LR-?)?0*(\d+)$/)
    query = code
      ? query.eq('id', Number(code[1]))
      : query.or(`consumer_name.ilike.%${term}%,email.ilike.%${term}%,document_number.ilike.%${term}%`)
  }

  const { data, error, count } = await query
  if (error) throw error
  return { complaints: data, total: count ?? 0 }
}

/** Latest creation date whose deadline has already passed (approximately). */
function complaintCutoff(now = new Date()): string {
  // Walk back until the deadline of that date falls before now
  const d = new Date(now)
  while (complaintDeadline(d) >= now) d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString()
}

export async function getComplaintByCode(client: Client, code: string) {
  const { data, error } = await client.from('complaints').select('*').eq('code', code.toUpperCase()).maybeSingle()
  if (error) throw error
  return data
}

export async function markComplaintInReview(client: Client, id: number) {
  const { data, error } = await client
    .from('complaints')
    .update({ status: 'en_revision' })
    .eq('id', id)
    .eq('status', 'recibido')
    .select('id')
  if (error) throw error
  if (!data?.length) throw noPermission()
}

/** Saves the answer and emails it to the consumer (server endpoint). */
export function respondComplaint(code: string, response: string) {
  return $fetch<{ emailed: boolean }>(`/api/admin/reclamos/${encodeURIComponent(code)}/respuesta`, {
    method: 'POST',
    body: { response },
  })
}

// --- Sidebar badges -------------------------------------------------------
export interface InboxCounts {
  newMessages: number
  openComplaints: number
  overdueComplaints: number
}

export async function countInbox(client: Client): Promise<InboxCounts> {
  const [messages, complaints] = await Promise.all([
    client.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'nuevo'),
    client.from('complaints').select('created_at').neq('status', 'respondido'),
  ])
  if (messages.error) throw messages.error
  if (complaints.error) throw complaints.error
  const now = new Date()
  return {
    newMessages: messages.count ?? 0,
    openComplaints: complaints.data.length,
    overdueComplaints: complaints.data.filter(c => complaintDeadline(c.created_at) < now).length,
  }
}
