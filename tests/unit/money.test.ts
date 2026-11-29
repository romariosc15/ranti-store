import { describe, expect, it } from 'vitest'
import { discountPercent, formatPEN, splitIGV } from '../../shared/utils/money'

describe('formatPEN', () => {
  it('formatea céntimos como soles', () => {
    expect(formatPEN(429900)).toMatch(/S\/\s?4,299\.00/)
    expect(formatPEN(0)).toMatch(/S\/\s?0\.00/)
  })
})

describe('splitIGV', () => {
  it('separa base imponible e IGV del 18%', () => {
    expect(splitIGV(11800)).toEqual({ baseCents: 10000, igvCents: 1800 })
  })

  it('la suma siempre da el total aunque haya redondeo', () => {
    const { baseCents, igvCents } = splitIGV(12345)
    expect(baseCents + igvCents).toBe(12345)
  })
})

describe('discountPercent', () => {
  it('calcula el porcentaje de descuento', () => {
    expect(discountPercent(80, 100)).toBe(20)
  })

  it('devuelve 0 sin precio anterior o si no hay rebaja', () => {
    expect(discountPercent(100, null)).toBe(0)
    expect(discountPercent(100, 90)).toBe(0)
  })
})
