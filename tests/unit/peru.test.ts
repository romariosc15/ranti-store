import { describe, expect, it } from 'vitest'
import { isValidDNI, isValidRUC } from '../../shared/utils/peru'

describe('isValidDNI', () => {
  it('acepta 8 dígitos', () => {
    expect(isValidDNI('12345678')).toBe(true)
    expect(isValidDNI(' 12345678 ')).toBe(true)
  })

  it('rechaza otros formatos', () => {
    expect(isValidDNI('1234567')).toBe(false)
    expect(isValidDNI('1234567a')).toBe(false)
  })
})

describe('isValidRUC', () => {
  it('acepta un RUC con dígito verificador correcto', () => {
    expect(isValidRUC('20100047218')).toBe(true)
  })

  it('rechaza dígito verificador incorrecto', () => {
    expect(isValidRUC('20100047219')).toBe(false)
  })

  it('rechaza prefijos no válidos y longitudes erróneas', () => {
    expect(isValidRUC('30100047218')).toBe(false)
    expect(isValidRUC('2010004721')).toBe(false)
  })
})
