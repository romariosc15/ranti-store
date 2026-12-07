import { describe, expect, it } from 'vitest'
import {
  bannerSchema,
  emptyBanner,
  faqSchema,
  fromBannerRecord,
  swapOrder,
  toBannerRecord,
  toFaqRecord,
} from '../../shared/schemas/content'

const paths = (r: { success: boolean, error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map(i => i.path.join('.'))

const hero = {
  ...emptyBanner('hero'),
  title: 'Cyber Ranti',
  eyebrow: '-20%',
  link: '/productos?categoria=laptops',
  imageUrl: 'banners/cyber-ranti.webp',
  imageAlt: 'Laptops en oferta',
}

describe('bannerSchema', () => {
  it('accepts a complete hero banner', () => {
    expect(bannerSchema.safeParse(hero).success).toBe(true)
  })

  it('requires an image (with its description) in the main carousel', () => {
    expect(paths(bannerSchema.safeParse({ ...hero, imageUrl: null }))).toContain('imageUrl')
    expect(paths(bannerSchema.safeParse({ ...hero, imageAlt: '' }))).toContain('imageAlt')
  })

  it('lets a promo card go without an image or link', () => {
    expect(bannerSchema.safeParse({ ...emptyBanner('promo'), title: 'Envío gratis' }).success).toBe(true)
  })

  it('only accepts store paths or https links', () => {
    for (const link of ['/productos', 'https://example.com/promo']) {
      expect(bannerSchema.safeParse({ ...hero, link }).success).toBe(true)
    }
    for (const link of ['productos', '//evil.example', 'javascript:alert(1)', 'http://example.com']) {
      expect(paths(bannerSchema.safeParse({ ...hero, link }))).toContain('link')
    }
  })

  it('stores empty texts as null and round-trips', () => {
    const record = toBannerRecord(bannerSchema.parse({ ...emptyBanner('promo'), title: 'Paga con Yape' }))
    expect(record).toMatchObject({ eyebrow: null, subtitle: null, link: null, image_url: null, image_alt: null })
    expect(fromBannerRecord(toBannerRecord(bannerSchema.parse(hero)))).toEqual({ ...hero, subtitle: '' })
  })
})

describe('faqSchema', () => {
  it('requires topic, question and answer', () => {
    expect(paths(faqSchema.safeParse({ category: '', question: '¿?', answer: '', isPublished: true })))
      .toEqual(['category', 'question', 'answer'])
  })

  it('maps to database columns', () => {
    const data = faqSchema.parse({ category: ' Envíos ', question: '¿Hacen envíos a provincias?', answer: 'Sí, a todo el Perú.', isPublished: false })
    expect(toFaqRecord(data)).toEqual({ category: 'Envíos', question: '¿Hacen envíos a provincias?', answer: 'Sí, a todo el Perú.', is_published: false })
  })
})

describe('swapOrder', () => {
  const items = [{ id: 1, sort_order: 1 }, { id: 2, sort_order: 4 }, { id: 3, sort_order: 9 }]

  it('swaps positions with the neighbour', () => {
    expect(swapOrder(items, 2, -1)).toEqual([{ id: 2, sort_order: 1 }, { id: 1, sort_order: 4 }])
    expect(swapOrder(items, 2, 1)).toEqual([{ id: 2, sort_order: 9 }, { id: 3, sort_order: 4 }])
  })

  it('does nothing at the edges', () => {
    expect(swapOrder(items, 1, -1)).toEqual([])
    expect(swapOrder(items, 3, 1)).toEqual([])
  })

  it('still moves items that share the same position', () => {
    const tied = [{ id: 1, sort_order: 0 }, { id: 2, sort_order: 0 }]
    expect(swapOrder(tied, 2, -1)).toEqual([{ id: 2, sort_order: -1 }, { id: 1, sort_order: 0 }])
  })
})
