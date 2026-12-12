import type { CheckoutResult } from '~~/shared/schemas/checkout'
import type { PaymentResult } from '~~/shared/schemas/payment'

// The order this browser just placed, kept between checkout, payment and
// confirmation. It disappears when the tab is closed.
const KEY = 'ranti-last-order'

export interface LastOrder extends CheckoutResult {
  email: string
  /** Prefills the cardholder document */
  dni?: string
  payment?: Exclude<PaymentResult['status'], 'rejected'>
}

export function readLastOrder(): LastOrder | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null')
  }
  catch {
    return null
  }
}

export function saveLastOrder(order: LastOrder) {
  sessionStorage.setItem(KEY, JSON.stringify(order))
}
