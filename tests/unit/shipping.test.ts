import { describe, expect, it } from 'vitest'
import {
  SHIPPING_LIMA_CALLAO_CENTS,
  SHIPPING_PROVINCIAS_CENTS,
  shippingCost,
} from '../../shared/utils/shipping'

describe('shippingCost', () => {
  it('cobra tarifa de Lima y Callao', () => {
    expect(shippingCost(10000, 'Lima')).toBe(SHIPPING_LIMA_CALLAO_CENTS)
    expect(shippingCost(10000, 'Callao')).toBe(SHIPPING_LIMA_CALLAO_CENTS)
  })

  it('cobra tarifa de provincias en el resto del país', () => {
    expect(shippingCost(10000, 'Cusco')).toBe(SHIPPING_PROVINCIAS_CENTS)
  })

  it('es gratis desde S/ 500, aunque no haya departamento', () => {
    expect(shippingCost(50000, 'Puno')).toBe(0)
    expect(shippingCost(50000, null)).toBe(0)
  })

  it('devuelve null si falta el departamento y no aplica envío gratis', () => {
    expect(shippingCost(10000, undefined)).toBeNull()
  })

  it('un carrito vacío no paga envío', () => {
    expect(shippingCost(0, 'Lima')).toBe(0)
  })
})
