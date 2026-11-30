import { describe, expect, it } from 'vitest'
import { complaintSchema } from '../../shared/schemas/complaint'
import { contactSchema } from '../../shared/schemas/contact'

const paths = (r: { success: boolean, error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map(i => i.path.join('.'))

describe('contactSchema', () => {
  const valid = {
    name: 'Ana Quispe',
    email: 'ana@ejemplo.pe',
    phone: '',
    subject: 'ventas',
    message: 'Quisiera saber si la laptop tiene teclado en español.',
    acceptPrivacy: true,
    website: '',
  }

  it('acepta un mensaje válido (celular opcional)', () => {
    expect(contactSchema.safeParse(valid).success).toBe(true)
  })

  it('exige aceptar la privacidad y un mensaje con contenido', () => {
    expect(paths(contactSchema.safeParse({ ...valid, acceptPrivacy: false, message: 'hola' })))
      .toEqual(expect.arrayContaining(['acceptPrivacy', 'message']))
  })

  it('rechaza el campo trampa lleno (bots)', () => {
    expect(paths(contactSchema.safeParse({ ...valid, website: 'http://spam' }))).toContain('website')
  })
})

describe('complaintSchema', () => {
  const valid = {
    consumerName: 'Luis Mamani',
    documentType: 'DNI',
    documentNumber: '12345678',
    address: 'Jr. Cusco 456, Arequipa',
    phone: '',
    email: 'luis@ejemplo.pe',
    isMinor: false,
    itemType: 'producto',
    itemDescription: 'Audífonos Wayra ANC',
    claimType: 'reclamo',
    detail: 'El producto llegó con el estuche dañado y no carga.',
    consumerRequest: 'Solicito el cambio del producto.',
    acceptTerms: true,
  }

  it('acepta una hoja de reclamación válida', () => {
    expect(complaintSchema.safeParse(valid).success).toBe(true)
  })

  it('valida el DNI y el RUC según el tipo de documento', () => {
    expect(paths(complaintSchema.safeParse({ ...valid, documentNumber: '1234567' }))).toContain('documentNumber')
    expect(paths(complaintSchema.safeParse({ ...valid, documentType: 'RUC', documentNumber: '20100047219' }))).toContain('documentNumber')
    expect(complaintSchema.safeParse({ ...valid, documentType: 'RUC', documentNumber: '20100047218' }).success).toBe(true)
  })

  it('exige apoderado si el consumidor es menor de edad', () => {
    expect(paths(complaintSchema.safeParse({ ...valid, isMinor: true }))).toContain('guardianName')
    expect(complaintSchema.safeParse({ ...valid, isMinor: true, guardianName: 'Rosa Mamani' }).success).toBe(true)
  })

  it('exige detalle, pedido y la declaración de veracidad', () => {
    expect(paths(complaintSchema.safeParse({ ...valid, detail: 'corto', consumerRequest: '', acceptTerms: false })))
      .toEqual(expect.arrayContaining(['detail', 'consumerRequest', 'acceptTerms']))
  })
})
