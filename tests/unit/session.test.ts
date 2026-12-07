import { describe, expect, it } from 'vitest'
import {
  ADMIN_IDLE_MS,
  ADMIN_MAX_SESSION_MS,
  idleRemaining,
  sessionEnd,
  signedInAtFromClaims,
} from '../../shared/utils/session'

const now = Date.UTC(2026, 11, 7, 15)

describe('sessionEnd', () => {
  it('keeps an active, recent session', () => {
    expect(sessionEnd({ now, lastActivity: now - 60_000, signedInAt: now - 3_600_000 })).toBeNull()
  })

  it('ends after 30 minutes without activity', () => {
    expect(sessionEnd({ now, lastActivity: now - ADMIN_IDLE_MS })).toBe('idle')
    expect(sessionEnd({ now, lastActivity: now - ADMIN_IDLE_MS + 1 })).toBeNull()
  })

  it('ends 8 hours after signing in even with activity', () => {
    expect(sessionEnd({ now, lastActivity: now, signedInAt: now - ADMIN_MAX_SESSION_MS })).toBe('max-age')
  })

  it('applies no maximum when the sign-in time is unknown', () => {
    expect(sessionEnd({ now, lastActivity: now, signedInAt: null })).toBeNull()
  })
})

describe('idleRemaining', () => {
  it('counts down to zero', () => {
    expect(idleRemaining(now, now - 10 * 60_000)).toBe(20 * 60_000)
    expect(idleRemaining(now, now - 2 * ADMIN_IDLE_MS)).toBe(0)
  })
})

describe('signedInAtFromClaims', () => {
  it('reads the latest authentication timestamp from amr', () => {
    const claims = { amr: [{ method: 'password', timestamp: 1_765_000_000 }, { method: 'otp', timestamp: 1_765_000_500 }] }
    expect(signedInAtFromClaims(claims)).toBe(1_765_000_500_000)
  })

  it('returns null without amr', () => {
    expect(signedInAtFromClaims({ sub: 'x' })).toBeNull()
    expect(signedInAtFromClaims(null)).toBeNull()
  })
})
