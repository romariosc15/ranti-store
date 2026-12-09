import { z } from 'zod'

// Zod probes `new Function('')` to decide whether to compile fast parsers.
// Our Content-Security-Policy blocks eval, so the probe logs a CSP violation
// in the browser. The probe runs as soon as a z.object() is created, which
// happens while modules load (before any Nuxt plugin), so the config must be
// applied here: every schema imports `z` from this file, never from 'zod'.
z.config({ jitless: true })

export { z }
