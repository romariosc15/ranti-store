/** Maximum number of products in a comparison. */
export const MAX_COMPARE = 4

export interface SpecRow {
  /** Spec name, e.g. "RAM" */
  key: string
  /** One value per product, in the same order; null when a product lacks it */
  values: (string | null)[]
  /** True when not every product has the same value */
  differs: boolean
}

/**
 * Builds the comparison table: one row per spec found in any product, keeping
 * the order in which specs first appear, and flags the rows whose values differ.
 */
export function compareSpecs(specsList: Record<string, unknown>[]): SpecRow[] {
  const keys: string[] = []
  for (const specs of specsList) {
    for (const key of Object.keys(specs)) {
      if (!keys.includes(key)) keys.push(key)
    }
  }

  return keys.map((key) => {
    const values = specsList.map((specs) => {
      const value = specs[key]
      return value === undefined || value === null || value === '' ? null : String(value)
    })
    const normalized = values.map(v => v?.trim().toLowerCase() ?? null)
    return { key, values, differs: new Set(normalized).size > 1 }
  })
}
