import { describe, expect, it } from 'vitest'
import { timeLeft, weeklyDealsEnd } from '../../shared/utils/deals'

describe('weeklyDealsEnd', () => {
  it('ends on Sunday 23:59:59 Lima time (Monday 04:59:59 UTC)', () => {
    // Wednesday, December 2, 2026, 10:00 in Lima (15:00 UTC)
    const end = weeklyDealsEnd(Date.UTC(2026, 11, 2, 15, 0, 0))
    expect(new Date(end).toISOString()).toBe('2026-12-07T04:59:59.000Z')
  })

  it('Sunday night in Lima is still the same week', () => {
    // Sunday, December 6, 22:00 in Lima = Monday 03:00 UTC
    const end = weeklyDealsEnd(Date.UTC(2026, 11, 7, 3, 0, 0))
    expect(new Date(end).toISOString()).toBe('2026-12-07T04:59:59.000Z')
  })
})

describe('timeLeft', () => {
  it('splits into days, hours, minutes and seconds', () => {
    const now = 0
    const end = ((2 * 24 + 3) * 60 + 4) * 60 * 1000 + 5000
    expect(timeLeft(end, now)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 })
  })

  it('never returns negative values', () => {
    expect(timeLeft(0, 10_000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  })
})
