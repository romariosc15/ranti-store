// Admin panel session limits. Supabase (free plan) keeps a session alive for
// as long as its refresh token is used, so the panel enforces its own limits.

/** Signed out after this long without activity. */
export const ADMIN_IDLE_MS = 30 * 60 * 1000
/** Signed out after this long since signing in, even with activity. */
export const ADMIN_MAX_SESSION_MS = 8 * 60 * 60 * 1000
/** Warning shown this long before the idle sign-out. */
export const ADMIN_IDLE_WARNING_MS = 2 * 60 * 1000

export type SessionEnd = 'idle' | 'max-age'

export interface SessionTimes {
  now: number
  /** Last activity in this session (ms). */
  lastActivity: number
  /** When the user signed in (ms); unknown = no maximum is applied. */
  signedInAt?: number | null
}

/** Why the session must end now, or null if it is still valid. */
export function sessionEnd({ now, lastActivity, signedInAt }: SessionTimes): SessionEnd | null {
  if (signedInAt && now - signedInAt >= ADMIN_MAX_SESSION_MS) return 'max-age'
  if (now - lastActivity >= ADMIN_IDLE_MS) return 'idle'
  return null
}

/** Milliseconds left before the idle sign-out. */
export function idleRemaining(now: number, lastActivity: number): number {
  return Math.max(0, ADMIN_IDLE_MS - (now - lastActivity))
}

/**
 * Sign-in time from the Supabase JWT claims: `amr` lists the methods used to
 * authenticate with their timestamps (seconds). `iat` changes on every
 * refresh, so it cannot be used.
 */
export function signedInAtFromClaims(claims: unknown): number | null {
  const amr = (claims as { amr?: { timestamp?: number }[] } | null)?.amr
  if (!Array.isArray(amr)) return null
  const times = amr.map(a => a?.timestamp).filter((t): t is number => typeof t === 'number')
  return times.length ? Math.max(...times) * 1000 : null
}
