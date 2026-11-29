import { describe, expect, it } from 'vitest'
import { checkoutSchema } from '../../shared/schemas/checkout'

const valid = {
  email: 'cliente@ejemplo.pe',
  fullName: 'Ana Quispe',
  phone: '987654321',
  documentType: 'boleta',
  documentNumber: '12345678',
  departamento: 'Lima',
  provincia: 'Lima',
  distrito: 'Miraflores',
  direccion: 'Av. Larco 123',
  items: [{ productId: 1, quantity: 2 }],
}

function errorPaths(input: unknown) {
  const result = checkoutSchema.safeParse(input)
  return result.success ? [] : result.error.issues.map(i => i.path.join('.'))
}

describe('checkoutSchema', () => {
  it('acepta una compra con boleta', () => {
    expect(checkoutSchema.safeParse(valid).success).toBe(true)
  })

  it('exige DNI válido para boleta', () => {
    expect(errorPaths({ ...valid, documentNumber: '123' })).toContain('documentNumber')
  })

  it('exige RUC válido y razón social para factura', () => {
    expect(errorPaths({ ...valid, documentType: 'factura', documentNumber: '12345678' }))
      .toEqual(expect.arrayContaining(['documentNumber', 'businessName']))

    expect(checkoutSchema.safeParse({
      ...valid,
      documentType: 'factura',
      documentNumber: '20100047218',
      businessName: 'Empresa Demo S.A.C.',
    }).success).toBe(true)
  })

  it('valida celular peruano de 9 dígitos', () => {
    expect(errorPaths({ ...valid, phone: '12345678' })).toContain('phone')
  })

  it('rechaza departamentos que no existen', () => {
    expect(errorPaths({ ...valid, departamento: 'Narnia' })).toContain('departamento')
  })

  it('rechaza carrito vacío, cantidades fuera de rango y productos repetidos', () => {
    expect(errorPaths({ ...valid, items: [] })).toContain('items')
    expect(errorPaths({ ...valid, items: [{ productId: 1, quantity: 11 }] })).toContain('items.0.quantity')
    expect(errorPaths({ ...valid, items: [{ productId: 1, quantity: 1 }, { productId: 1, quantity: 1 }] }))
      .toContain('items')
  })

  it('ignora precios enviados por el navegador', () => {
    const result = checkoutSchema.parse({ ...valid, items: [{ productId: 1, quantity: 1, priceCents: 1 }] })
    expect(result.items[0]).toEqual({ productId: 1, quantity: 1 })
  })
})
