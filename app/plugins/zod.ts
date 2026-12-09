import { z } from 'zod'

// Zod probes for `new Function` to speed up validation; our CSP forbids eval,
// so the probe only produced a CSP violation report. Skip it.
export default defineNuxtPlugin(() => {
  z.config({ jitless: true })
})
