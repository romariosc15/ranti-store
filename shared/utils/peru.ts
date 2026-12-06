/** Peruvian DNI: 8 digits. */
export function isValidDNI(value: string): boolean {
  return /^\d{8}$/.test(value.trim())
}

/**
 * Peruvian RUC: 11 digits, prefix 10, 15, 17 or 20, and a check digit
 * computed with SUNAT's modulo 11 algorithm.
 */
export function isValidRUC(value: string): boolean {
  const ruc = value.trim()
  if (!/^(10|15|17|20)\d{9}$/.test(ruc)) return false

  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]
  const sum = weights.reduce((acc, w, i) => acc + w * Number(ruc[i]), 0)
  const check = (11 - (sum % 11)) % 10
  return check === Number(ruc[10])
}
