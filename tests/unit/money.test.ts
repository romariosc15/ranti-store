import { describe, expect, it } from 'vitest'
import { discountPercent, formatPEN, splitIGV } from '../../shared/utils/money'

describe('formatPEN', () => {
  it('formats cents as soles', () => {
    expect(formatPEN(429900)).toMatch(/S\/\s?4,299\.00/)
    expect(formatPEN(0)).toMatch(/S\/\s?0\.00/)
  })
})

describe('splitIGV', () => {
  it('splits the taxable base and the 18% IGV', () => {
    expect(splitIGV(11800)).toEqual({ baseCents: 10000, igvCents: 1800 })
  })

  it('always adds up to the total despite rounding', () => {
    const { baseCents, igvCents } = splitIGV(12345)
    expect(baseCents + igvCents).toBe(12345)
  })
})

describe('discountPercent', () => {
  it('computes the discount percentage', () => {
    expect(discountPercent(80, 100)).toBe(20)
  })

  it('returns 0 without a previous price or when there is no markdown', () => {
    expect(discountPercent(100, null)).toBe(0)
    expect(discountPercent(100, 90)).toBe(0)
  })
})
