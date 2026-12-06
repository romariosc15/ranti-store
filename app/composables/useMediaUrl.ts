/**
 * Turns a path stored in the database (relative to the public "media" bucket
 * in Supabase Storage) into a full URL. Absolute URLs are returned
 * unchanged.
 */
export function useMediaUrl() {
  const base = useRuntimeConfig().public.supabase.url

  return (path: string | null | undefined): string | undefined => {
    if (!path) return undefined
    if (/^https?:\/\//.test(path)) return path
    return `${base}/storage/v1/object/public/media/${path.replace(/^\/+/, '')}`
  }
}
