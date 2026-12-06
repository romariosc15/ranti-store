// Demo shipping rates (in PEN cents). Adjustable per client.

export const DEPARTAMENTOS = [
  'Amazonas', 'Áncash', 'Apurímac', 'Arequipa', 'Ayacucho', 'Cajamarca', 'Callao', 'Cusco',
  'Huancavelica', 'Huánuco', 'Ica', 'Junín', 'La Libertad', 'Lambayeque', 'Lima', 'Loreto',
  'Madre de Dios', 'Moquegua', 'Pasco', 'Piura', 'Puno', 'San Martín', 'Tacna', 'Tumbes', 'Ucayali',
] as const

export type Departamento = typeof DEPARTAMENTOS[number]

export const FREE_SHIPPING_FROM_CENTS = 50000 // free shipping from S/ 500
export const SHIPPING_LIMA_CALLAO_CENTS = 1500 // S/ 15
export const SHIPPING_PROVINCIAS_CENTS = 2500 // S/ 25

/** Shipping cost by department and subtotal. Without a department it returns null (cannot be calculated yet). */
export function shippingCost(subtotalCents: number, departamento?: string | null): number | null {
  if (subtotalCents <= 0) return 0
  if (subtotalCents >= FREE_SHIPPING_FROM_CENTS) return 0
  if (!departamento) return null
  return departamento === 'Lima' || departamento === 'Callao'
    ? SHIPPING_LIMA_CALLAO_CENTS
    : SHIPPING_PROVINCIAS_CENTS
}
