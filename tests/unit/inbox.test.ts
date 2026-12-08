import { describe, expect, it } from 'vitest'
import { cleanSearch, complaintDeadline, deadlineLabel, deadlineState } from '../../shared/utils/inbox'
import { complaintResponseSchema } from '../../shared/schemas/complaint'
import { complaintResponseEmail, type StoreInfo } from '../../server/utils/email-templates'

describe('complaintDeadline', () => {
  it('counts 15 business days, skipping weekends', () => {
    // Monday 2026-12-07 → three full weeks later: Monday 2026-12-28
    expect(complaintDeadline('2026-12-07T15:00:00Z').toISOString().slice(0, 10)).toBe('2026-12-28')
    // Friday 2026-12-11 → Friday 2027-01-01
    expect(complaintDeadline('2026-12-11T15:00:00Z').toISOString().slice(0, 10)).toBe('2027-01-01')
  })
})

describe('deadlineState', () => {
  const created = '2026-12-07T15:00:00Z'

  it('is answered once responded', () => {
    expect(deadlineState(created, 'respondido', new Date('2027-02-01'))).toEqual({ kind: 'answered' })
  })

  it('counts down and flags the last days as urgent', () => {
    expect(deadlineState(created, 'recibido', new Date('2026-12-08T15:00:00Z'))).toEqual({ kind: 'due', days: 20, urgent: false })
    expect(deadlineState(created, 'en_revision', new Date('2026-12-26T15:00:00Z'))).toEqual({ kind: 'due', days: 2, urgent: true })
  })

  it('reports how long it is overdue', () => {
    const state = deadlineState(created, 'recibido', new Date('2026-12-31T16:00:00Z'))
    expect(state).toEqual({ kind: 'overdue', days: 3 })
    expect(deadlineLabel(state)).toBe('Vencido hace 3 días')
  })
})

describe('cleanSearch', () => {
  it('removes characters that would break the database filter', () => {
    expect(cleanSearch('ana,status.eq.x(%)')).toBe('ana status.eq.x')
    expect(cleanSearch(undefined)).toBe('')
  })
})

describe('complaintResponseSchema', () => {
  it('requires a meaningful answer', () => {
    expect(complaintResponseSchema.safeParse({ response: 'Ok' }).success).toBe(false)
    expect(complaintResponseSchema.safeParse({ response: 'Revisamos tu pedido y te reembolsaremos el envío.' }).success).toBe(true)
  })
})

describe('complaintResponseEmail', () => {
  const store: StoreInfo = {
    siteUrl: 'https://ranti.jaimesarmiento.dev',
    companyName: 'Ranti Store S.A.C.',
    companyRuc: '20123456789',
    companyAddress: 'Av. Ejemplo 123',
    contactEmail: 'contact@ranti.jaimesarmiento.dev',
  }

  it('includes the answer and escapes customer text', () => {
    const email = complaintResponseEmail({
      code: 'LR-000012',
      createdAt: '2026-12-07T15:00:00Z',
      respondedAt: '2026-12-09T15:00:00Z',
      consumerName: 'Ana <b>Quispe</b>',
      claimType: 'reclamo',
      detail: 'Llegó dañado',
      consumerRequest: 'Cambio del producto',
      response: 'Te enviaremos uno nuevo.',
    }, store)
    expect(email.subject).toBe('Respuesta a tu hoja de reclamación LR-000012 - Ranti Store')
    expect(email.html).toContain('Te enviaremos uno nuevo.')
    expect(email.html).toContain('Ana &lt;b&gt;Quispe&lt;/b&gt;')
    expect(email.text).toContain('INDECOPI')
  })
})
