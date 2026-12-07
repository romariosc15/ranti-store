import { describe, expect, it } from 'vitest'
import { newPasswordSchema, recoverPasswordSchema } from '../../shared/schemas/password'

const paths = (r: { success: boolean, error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map(i => i.path.join('.'))

describe('newPasswordSchema', () => {
  it('accepts a password with letters and numbers that is confirmed', () => {
    expect(newPasswordSchema.safeParse({ password: 'ranti2026', confirm: 'ranti2026' }).success).toBe(true)
  })

  it('rejects short passwords or passwords without numbers', () => {
    expect(paths(newPasswordSchema.safeParse({ password: 'abc1', confirm: 'abc1' }))).toContain('password')
    expect(paths(newPasswordSchema.safeParse({ password: 'solo-letras', confirm: 'solo-letras' }))).toContain('password')
  })

  it('flags the confirmation when it does not match', () => {
    expect(paths(newPasswordSchema.safeParse({ password: 'ranti2026', confirm: 'ranti2027' }))).toEqual(['confirm'])
  })
})

describe('recoverPasswordSchema', () => {
  it('requires a valid email', () => {
    expect(recoverPasswordSchema.safeParse({ email: 'ana@ejemplo.pe' }).success).toBe(true)
    expect(recoverPasswordSchema.safeParse({ email: 'ana' }).success).toBe(false)
  })
})
