import { describe, expect, it } from 'vitest'
import { timeLeft, weeklyDealsEnd } from '../../shared/utils/deals'

describe('weeklyDealsEnd', () => {
  it('termina el domingo 23:59:59 hora de Lima (04:59:59 UTC del lunes)', () => {
    // Miércoles 2 de diciembre de 2026, 10:00 en Lima (15:00 UTC)
    const end = weeklyDealsEnd(Date.UTC(2026, 11, 2, 15, 0, 0))
    expect(new Date(end).toISOString()).toBe('2026-12-07T04:59:59.000Z')
  })

  it('el domingo por la noche en Lima sigue siendo la misma semana', () => {
    // Domingo 6 de diciembre, 22:00 en Lima = lunes 03:00 UTC
    const end = weeklyDealsEnd(Date.UTC(2026, 11, 7, 3, 0, 0))
    expect(new Date(end).toISOString()).toBe('2026-12-07T04:59:59.000Z')
  })
})

describe('timeLeft', () => {
  it('descompone en días, horas, minutos y segundos', () => {
    const now = 0
    const end = ((2 * 24 + 3) * 60 + 4) * 60 * 1000 + 5000
    expect(timeLeft(end, now)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 })
  })

  it('nunca devuelve valores negativos', () => {
    expect(timeLeft(0, 10_000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  })
})
