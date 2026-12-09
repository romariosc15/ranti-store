import { z } from './zod'

// Admin content: home page banners and FAQs

export const BANNER_PLACEMENTS = [
  { value: 'hero', label: 'Carrusel principal', description: 'Portada, ancho completo. Imagen 1600 × 800 px.' },
  { value: 'promo', label: 'Tarjeta promocional', description: 'Debajo del carrusel. Se muestran las 2 primeras activas.' },
] as const

export type BannerPlacement = typeof BANNER_PLACEMENTS[number]['value']

/** Promo cards shown on the home page (the rest stay saved but hidden). */
export const MAX_VISIBLE_PROMOS = 2

const optionalText = (max: number) => z.string().trim().max(max).optional()

/** Internal path ("/productos?categoria=laptops") or full https URL. */
export const linkSchema = z.string().trim().max(300)
  .refine(v => v === '' || /^\/(?!\/)\S*$/.test(v) || /^https:\/\/\S+$/.test(v), 'Usa una ruta como /productos o una URL https://')
  .optional()

export const bannerSchema = z
  .object({
    placement: z.enum(['hero', 'promo'], 'Elige dónde se muestra'),
    eyebrow: optionalText(40),
    title: z.string().trim().min(3, 'Ingresa el título').max(80),
    subtitle: optionalText(160),
    link: linkSchema,
    imageUrl: z.string().nullable().optional(),
    imageAlt: optionalText(160),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.placement === 'hero' && !data.imageUrl) {
      ctx.addIssue({ code: 'custom', path: ['imageUrl'], message: 'El carrusel principal necesita una imagen' })
    }
    if (data.imageUrl && !data.imageAlt) {
      ctx.addIssue({ code: 'custom', path: ['imageAlt'], message: 'Describe la imagen para lectores de pantalla' })
    }
  })

export type BannerInput = z.input<typeof bannerSchema>
export type BannerData = z.output<typeof bannerSchema>

export interface BannerRecord {
  placement: BannerPlacement
  eyebrow: string | null
  title: string
  subtitle: string | null
  link: string | null
  image_url: string | null
  image_alt: string | null
  is_active: boolean
}

export function toBannerRecord(data: BannerData): BannerRecord {
  return {
    placement: data.placement,
    eyebrow: data.eyebrow || null,
    title: data.title,
    subtitle: data.subtitle || null,
    link: data.link || null,
    image_url: data.imageUrl || null,
    image_alt: data.imageUrl ? (data.imageAlt || null) : null,
    is_active: data.isActive,
  }
}

export function fromBannerRecord(row: BannerRecord): BannerInput {
  return {
    placement: row.placement,
    eyebrow: row.eyebrow ?? '',
    title: row.title,
    subtitle: row.subtitle ?? '',
    link: row.link ?? '',
    imageUrl: row.image_url,
    imageAlt: row.image_alt ?? '',
    isActive: row.is_active,
  }
}

export function emptyBanner(placement: BannerPlacement = 'hero'): BannerInput {
  return { placement, eyebrow: '', title: '', subtitle: '', link: '', imageUrl: null, imageAlt: '', isActive: true }
}

export const faqSchema = z.object({
  category: z.string().trim().min(3, 'Ingresa el tema').max(40),
  question: z.string().trim().min(10, 'Escribe la pregunta completa').max(200),
  answer: z.string().trim().min(10, 'Escribe la respuesta').max(2000),
  isPublished: z.boolean(),
})

export type FaqInput = z.input<typeof faqSchema>
export type FaqData = z.output<typeof faqSchema>

export interface FaqRecord {
  category: string
  question: string
  answer: string
  is_published: boolean
}

export function toFaqRecord(data: FaqData): FaqRecord {
  return { category: data.category, question: data.question, answer: data.answer, is_published: data.isPublished }
}

export function fromFaqRecord(row: FaqRecord): FaqInput {
  return { category: row.category, question: row.question, answer: row.answer, isPublished: row.is_published }
}

export function emptyFaq(category = ''): FaqInput {
  return { category, question: '', answer: '', isPublished: true }
}

/**
 * Swaps an item with its neighbour inside its group and returns the
 * sort_order updates to save. Groups keep their positions in the overall list.
 */
export function swapOrder<T extends { id: number, sort_order: number }>(
  items: T[],
  id: number,
  direction: -1 | 1,
): { id: number, sort_order: number }[] {
  const index = items.findIndex(i => i.id === id)
  const neighbour = items[index + direction]
  const current = items[index]
  if (!current || !neighbour) return []
  // Equal values (old data) would not move: break the tie with the direction
  const a = current.sort_order
  const b = neighbour.sort_order === a ? a + direction : neighbour.sort_order
  return [
    { id: current.id, sort_order: b },
    { id: neighbour.id, sort_order: a },
  ]
}
