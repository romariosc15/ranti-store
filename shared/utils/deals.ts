// Las ofertas de la semana vencen el domingo a las 23:59:59, hora de Lima
// (UTC-5 todo el año: Perú no usa horario de verano).

const LIMA_OFFSET_MS = -5 * 60 * 60 * 1000

/** Instante (ms UTC) en que termina la semana de ofertas actual. */
export function weeklyDealsEnd(now: number = Date.now()): number {
  const lima = new Date(now + LIMA_OFFSET_MS) // "reloj" de Lima expresado en UTC
  const daysToSunday = (7 - lima.getUTCDay()) % 7
  const endLima = Date.UTC(lima.getUTCFullYear(), lima.getUTCMonth(), lima.getUTCDate() + daysToSunday, 23, 59, 59)
  return endLima - LIMA_OFFSET_MS
}

/** Días, horas, minutos y segundos restantes (nunca negativos). */
export function timeLeft(endMs: number, now: number = Date.now()) {
  let s = Math.max(0, Math.floor((endMs - now) / 1000))
  const days = Math.floor(s / 86400)
  s -= days * 86400
  const hours = Math.floor(s / 3600)
  s -= hours * 3600
  const minutes = Math.floor(s / 60)
  return { days, hours, minutes, seconds: s - minutes * 60 }
}
