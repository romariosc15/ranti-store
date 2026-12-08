// Contact messages and Libro de Reclamaciones: statuses and deadlines shared
// by the admin panel and the server.

type BadgeColor = 'error' | 'warning' | 'success' | 'neutral' | 'info'

export const MESSAGE_STATUSES = ['nuevo', 'leido', 'respondido'] as const
export type MessageStatus = typeof MESSAGE_STATUSES[number]

export const MESSAGE_STATUS: Record<MessageStatus, { label: string, color: BadgeColor, icon: string }> = {
  nuevo: { label: 'Nuevo', color: 'info', icon: 'i-lucide-mail' },
  leido: { label: 'Leído', color: 'warning', icon: 'i-lucide-mail-open' },
  respondido: { label: 'Respondido', color: 'success', icon: 'i-lucide-mail-check' },
}

export const COMPLAINT_STATUSES = ['recibido', 'en_revision', 'respondido'] as const
export type ComplaintStatus = typeof COMPLAINT_STATUSES[number]

export const COMPLAINT_STATUS: Record<ComplaintStatus, { label: string, color: BadgeColor, icon: string }> = {
  recibido: { label: 'Recibido', color: 'info', icon: 'i-lucide-inbox' },
  en_revision: { label: 'En revisión', color: 'warning', icon: 'i-lucide-search' },
  respondido: { label: 'Respondido', color: 'success', icon: 'i-lucide-check' },
}

export const CLAIM_TYPE_LABEL = { reclamo: 'Reclamo', queja: 'Queja' } as const

/** Business days (Monday to Friday) the store has to answer a complaint. */
export const COMPLAINT_RESPONSE_DAYS = 15

const DAY_MS = 24 * 60 * 60 * 1000

const isBusinessDay = (d: Date) => d.getUTCDay() !== 0 && d.getUTCDay() !== 6

/**
 * Approximate legal deadline: 15 business days after the complaint was
 * registered (public holidays are not counted).
 */
export function complaintDeadline(createdAt: string | Date, days = COMPLAINT_RESPONSE_DAYS): Date {
  const d = new Date(createdAt)
  let added = 0
  while (added < days) {
    d.setUTCDate(d.getUTCDate() + 1)
    if (isBusinessDay(d)) added++
  }
  return d
}

export type DeadlineState
  = | { kind: 'answered' }
    | { kind: 'overdue', days: number }
    | { kind: 'due', days: number, urgent: boolean }

/** Business days after the date of `from` up to and including the date of `to`. */
export function businessDaysBetween(from: Date, to: Date): number {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()))
  const end = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate())
  let count = 0
  while (d.getTime() < end) {
    d.setTime(d.getTime() + DAY_MS)
    if (isBusinessDay(d)) count++
  }
  return count
}

/** Where an open complaint stands against its deadline, in business days. */
export function deadlineState(createdAt: string, status: ComplaintStatus, now = new Date()): DeadlineState {
  if (status === 'respondido') return { kind: 'answered' }
  const deadline = complaintDeadline(createdAt)
  if (now > deadline) return { kind: 'overdue', days: Math.max(1, businessDaysBetween(deadline, now)) }
  const days = businessDaysBetween(now, deadline)
  return { kind: 'due', days, urgent: days <= 3 }
}

const businessDays = (n: number) => n === 1 ? '1 día hábil' : `${n} días hábiles`

export function deadlineLabel(state: DeadlineState): string {
  if (state.kind === 'answered') return 'Respondido'
  if (state.kind === 'overdue') return `Vencido hace ${businessDays(state.days)}`
  if (state.days === 0) return 'Vence hoy'
  return `Vence en ${businessDays(state.days)}`
}

/** Search terms go inside a PostgREST "or" filter: commas, parentheses and % would break it. */
export function cleanSearch(value: string | undefined): string {
  return (value ?? '').replace(/[,()%*\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
}
