import type { Ref } from 'vue'

/** Turns a backend failure into a 503 error that renders the error page. */
export function throwIfUnavailable(error: Ref<unknown>) {
  if (error.value) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Servicio temporalmente no disponible',
    })
  }
}
