import type { H3Event } from 'h3'

/** Cloudflare Workers Rate Limiting binding (see "ratelimits" in wrangler.jsonc). */
interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>
}

export type LimiterName = 'FORMS_LIMITER' | 'CHECKOUT_LIMITER'

/**
 * Counts one request for this client IP and route. Returns false once the
 * limit of the binding is exceeded. Without the binding (local development)
 * nothing is limited.
 */
export async function withinRateLimit(event: H3Event, limiter: LimiterName, scope: string): Promise<boolean> {
  const binding = (event.context.cloudflare?.env as Record<string, unknown> | undefined)?.[limiter] as RateLimiter | undefined
  if (!binding) return true
  const ip = getRequestHeader(event, 'cf-connecting-ip') ?? getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'
  try {
    const { success } = await binding.limit({ key: `${scope}:${ip}` })
    return success
  }
  catch (error) {
    // A failing limiter must not take the store down
    console.error('[rate-limit]', error)
    return true
  }
}
