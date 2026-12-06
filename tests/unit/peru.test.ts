import { describe, expect, it } from 'vitest'
import { isValidDNI, isValidRUC } from '../../shared/utils/peru'

describe('isValidDNI', () => {
  it('accepts 8 digits', () => {
    expect(isValidDNI('12345678')).toBe(true)
    expect(isValidDNI(' 12345678 ')).toBe(true)
  })

  it('rejects other formats', () => {
    expect(isValidDNI('1234567')).toBe(false)
    expect(isValidDNI('1234567a')).toBe(false)
  })
})

describe('isValidRUC', () => {
  it('accepts a RUC with a correct check digit', () => {
    expect(isValidRUC('20100047218')).toBe(true)
  })

  it('rejects an incorrect check digit', () => {
    expect(isValidRUC('20100047219')).toBe(false)
  })

  it('rejects invalid prefixes and wrong lengths', () => {
    expect(isValidRUC('30100047218')).toBe(false)
    expect(isValidRUC('2010004721')).toBe(false)
  })
})
