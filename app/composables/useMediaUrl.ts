/**
 * Convierte una ruta guardada en la base de datos (relativa al bucket público
 * "media" de Supabase Storage) en una URL completa. Las URLs absolutas se
 * devuelven tal cual.
 */
export function useMediaUrl() {
  const base = useRuntimeConfig().public.supabase.url

  return (path: string | null | undefined): string | undefined => {
    if (!path) return undefined
    if (/^https?:\/\//.test(path)) return path
    return `${base}/storage/v1/object/public/media/${path.replace(/^\/+/, '')}`
  }
}
