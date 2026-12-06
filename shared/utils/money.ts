export const IGV_RATE = 0.18

const penFormatter = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  minimumFractionDigits: 2,
})

/** Formats sol cents: 429900 -> "S/ 4,299.00" */
export function formatPEN(cents: number): string {
  return penFormatter.format(cents / 100)
}

/** Splits an IGV-inclusive price into taxable base and IGV (in cents). */
export function splitIGV(totalCents: number): { baseCents: number, igvCents: number } {
  const baseCents = Math.round(totalCents / (1 + IGV_RATE))
  return { baseCents, igvCents: totalCents - baseCents }
}

/** Whole-number discount percentage between the previous and current price. */
export function discountPercent(priceCents: number, compareAtCents: number | null | undefined): number {
  if (!compareAtCents || compareAtCents <= priceCents) return 0
  return Math.round((1 - priceCents / compareAtCents) * 100)
}
