import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '~~/shared/types/database'
import { MAX_IMAGE_BYTES } from '~~/shared/schemas/product'

type Client = SupabaseClient<Database>

/** Folders of the "media" bucket the admin panel can write to (see Storage policies). */
export type MediaFolder = 'products' | 'banners'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

export function validateImageFile(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return `${file.name}: usa JPG, PNG, WebP o AVIF`
  if (file.size > MAX_IMAGE_BYTES * 4) return `${file.name}: la imagen pesa más de 20 MB`
  return null
}

/**
 * Shrinks the image to at most `maxSide` px and converts it to WebP in the
 * browser (smaller files, same format for the whole site). If the browser
 * cannot do it, the original file is uploaded.
 */
async function toWebp(file: File, maxSide: number): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.85))
    if (blob && blob.type === 'image/webp') return blob
  }
  catch {
    // Fall back to the original file
  }
  return file
}

/** Uploads an image to Storage and returns its path inside the "media" bucket. */
export async function uploadMediaImage(
  client: Client,
  file: File,
  folder: MediaFolder,
  name: string,
  maxSide = 1600,
): Promise<string> {
  const blob = await toWebp(file, maxSide)
  if (blob.size > MAX_IMAGE_BYTES) throw new Error(`${file.name}: pesa más de 5 MB incluso optimizada`)
  const ext = blob.type === 'image/webp' ? 'webp' : (file.name.split('.').pop()?.toLowerCase() ?? 'jpg')
  const path = `${folder}/${name}-${crypto.randomUUID().slice(0, 8)}.${ext}`
  const { error } = await client.storage.from('media').upload(path, blob, {
    contentType: blob.type || file.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) {
    throw new Error(/row-level security|unauthorized|403/i.test(error.message)
      ? 'No tienes permiso para subir imágenes'
      : `${file.name}: ${error.message}`)
  }
  return path
}

/** Removes images from Storage; paths outside `folder` (or absolute URLs) are skipped. */
export async function removeMediaImages(client: Client, paths: (string | null | undefined)[], folder: MediaFolder) {
  const own = paths.filter((p): p is string => !!p && p.startsWith(`${folder}/`))
  if (!own.length) return
  const { error } = await client.storage.from('media').remove(own)
  if (error) console.warn('[media] could not remove images', error.message)
}
