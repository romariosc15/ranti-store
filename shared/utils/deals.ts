// Weekly deals end on Sunday at 23:59:59, Lima time
// (UTC-5 all year round: Peru has no daylight saving time).

const LIMA_OFFSET_MS = -5 * 60 * 60 * 1000

/** Instant (UTC ms) when the current deals week ends. */
export function weeklyDealsEnd(now: number = Date.now()): number {
  const lima = new Date(now + LIMA_OFFSET_MS) // Lima "wall clock" expressed in UTC
  const daysToSunday = (7 - lima.getUTCDay()) % 7
  const endLima = Date.UTC(lima.getUTCFullYear(), lima.getUTCMonth(), lima.getUTCDate() + daysToSunday, 23, 59, 59)
  return endLima - LIMA_OFFSET_MS
}

/** Days, hours, minutes and seconds left (never negative). */
export function timeLeft(endMs: number, now: number = Date.now()) {
  let s = Math.max(0, Math.floor((endMs - now) / 1000))
  const days = Math.floor(s / 86400)
  s -= days * 86400
  const hours = Math.floor(s / 3600)
  s -= hours * 3600
  const minutes = Math.floor(s / 60)
  return { days, hours, minutes, seconds: s - minutes * 60 }
}
