import type { Ref } from 'vue'

/** Convierte un fallo del backend en un error 503 que muestra la página de error. */
export function throwIfUnavailable(error: Ref<unknown>) {
  if (error.value) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Servicio temporalmente no disponible',
    })
  }
}
