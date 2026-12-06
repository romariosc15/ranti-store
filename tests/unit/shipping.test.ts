import { describe, expect, it } from 'vitest'
import {
  SHIPPING_LIMA_CALLAO_CENTS,
  SHIPPING_PROVINCIAS_CENTS,
  shippingCost,
} from '../../shared/utils/shipping'

describe('shippingCost', () => {
  it('charges the Lima and Callao rate', () => {
    expect(shippingCost(10000, 'Lima')).toBe(SHIPPING_LIMA_CALLAO_CENTS)
    expect(shippingCost(10000, 'Callao')).toBe(SHIPPING_LIMA_CALLAO_CENTS)
  })

  it('charges the provinces rate in the rest of the country', () => {
    expect(shippingCost(10000, 'Cusco')).toBe(SHIPPING_PROVINCIAS_CENTS)
  })

  it('is free from S/ 500, even without a department', () => {
    expect(shippingCost(50000, 'Puno')).toBe(0)
    expect(shippingCost(50000, null)).toBe(0)
  })

  it('returns null when the department is missing and free shipping does not apply', () => {
    expect(shippingCost(10000, undefined)).toBeNull()
  })

  it('an empty cart pays no shipping', () => {
    expect(shippingCost(0, 'Lima')).toBe(0)
  })
})
