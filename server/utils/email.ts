import type { H3Event } from 'h3'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '~~/shared/types/database'
import type { EmailContent, StoreInfo } from './email-templates'

export const EMAIL_FROM = 'Ranti Store <no-reply@ranti.jaimesarmiento.dev>'

/** Most emails one address can receive per hour from the same form. */
export const EMAILS_PER_HOUR = 3

/** Made-up domain of sample orders and E2E tests: never emailed. */
export function isTestAddress(email: string): boolean {
  return email.endsWith('@ejemplo.pe')
}

/**
 * Sends an email through the Resend API. Never throws: a failed email must
 * not break the order, complaint or message it belongs to. Without an API key
 * (local development without one) it only logs what would be sent.
 */
export async function sendEmail(
  event: H3Event | undefined, // undefined in scheduled tasks
  to: string,
  content: EmailContent,
  options: { replyTo?: string } = {},
): Promise<boolean> {
  const { resendApiKey, public: { contactEmail } } = useRuntimeConfig(event)

  // Sample orders and E2E tests use this made-up domain: sending there would
  // only bounce and hurt the sender reputation
  if (isTestAddress(to)) {
    console.info(`[email] Dirección de prueba, no se envía "${content.subject}"`)
    return false
  }

  if (!resendApiKey) {
    console.info(`[email] Sin NUXT_RESEND_API_KEY, no se envía "${content.subject}" a ${to}`)
    return false
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [to],
        // Customers reply to the store; store notifications reply to the customer
        reply_to: options.replyTo ?? (contactEmail || undefined),
        subject: content.subject,
        html: content.html,
        text: content.text,
      }),
    })
    if (!res.ok) {
      console.error('[email]', res.status, await res.text())
      return false
    }
    const { id } = await res.json() as { id?: string }
    console.info(`[email] Enviado "${content.subject}" (${id})`)
    return true
  }
  catch (error) {
    console.error('[email]', error)
    return false
  }
}

/**
 * Runs the email after the response is sent (Cloudflare keeps the worker alive
 * for it), so the customer never waits for the email provider.
 */
export function inBackground(event: H3Event, task: () => Promise<unknown>) {
  const promise = task().catch(error => console.error('[email]', error))
  event.waitUntil(promise)
}

/** Seller details printed in every email footer. */
export function storeInfo(event?: H3Event): StoreInfo {
  const config = useRuntimeConfig(event).public
  return {
    siteUrl: (config.siteUrl || (event ? getRequestURL(event).origin : '')).replace(/\/$/, ''),
    companyName: config.companyName,
    companyRuc: config.companyRuc,
    companyAddress: config.companyAddress,
    contactEmail: config.contactEmail,
  }
}

type RateLimitedTable = 'orders' | 'complaints' | 'contact_messages'

/**
 * Anti-spam: anyone can type someone else's address in a public form. Each
 * address gets at most EMAILS_PER_HOUR emails per form; the row is still saved.
 */
export async function canEmail(db: SupabaseClient<Database>, table: RateLimitedTable, email: string): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count, error } = await db
    .from(table)
    .select('id', { count: 'exact', head: true })
    .eq('email', email)
    .gte('created_at', since)

  if (error) return false
  return (count ?? 0) <= EMAILS_PER_HOUR
}
