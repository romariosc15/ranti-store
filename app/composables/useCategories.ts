import { listCategories } from '~/services/catalog'

/** Categorías compartidas por el header, el footer y la portada (una sola consulta). */
export function useCategories() {
  const client = useSupabaseClient()
  return useAsyncData('categories', () => listCategories(client), {
    default: () => [],
    getCachedData: (key, nuxtApp) => nuxtApp.payload.data[key] ?? nuxtApp.static.data[key],
  })
}
