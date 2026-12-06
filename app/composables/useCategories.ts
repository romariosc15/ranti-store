import { listCategories } from '~/services/catalog'

/** Categories shared by the header, the footer and the home page (a single query). */
export function useCategories() {
  const client = useSupabaseClient()
  return useAsyncData('categories', () => listCategories(client), {
    default: () => [],
    getCachedData: (key, nuxtApp) => nuxtApp.payload.data[key] ?? nuxtApp.static.data[key],
  })
}
