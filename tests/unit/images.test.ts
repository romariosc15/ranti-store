import { describe, expect, it } from 'vitest'
import { responsiveImage, transformedUrl } from '../../app/utils/images'

const photo = 'https://demo.supabase.co/storage/v1/object/public/media/products/a.webp'

describe('responsiveImage', () => {
  it('returns the original photo when transformations are off', () => {
    expect(responsiveImage(photo, 320, '50vw', false)).toEqual({ src: photo })
  })

  it('returns nothing to show when there is no photo', () => {
    expect(responsiveImage(undefined, 320, '50vw', true)).toEqual({ src: undefined })
  })

  it('offers widths up to twice the displayed size', () => {
    const image = responsiveImage(photo, 320, '50vw', true)
    expect(image.srcset).toBe([160, 320, 480, 640].map(w => `${transformedUrl(photo, w)} ${w}w`).join(', '))
    expect(image.src).toBe(transformedUrl(photo, 640))
    expect(image.sizes).toBe('50vw')
  })

  it('adds the first width that covers 2x screens', () => {
    expect(responsiveImage(photo, 144, '144px', true).srcset).toBe([160, 320].map(w => `${transformedUrl(photo, w)} ${w}w`).join(', '))
    expect(responsiveImage(photo, 1280, '100vw', true).src).toBe(transformedUrl(photo, 1600))
  })

  it('always offers at least the smallest width', () => {
    expect(responsiveImage(photo, 32, '32px', true).srcset).toBe(`${transformedUrl(photo, 160)} 160w`)
  })
})

describe('transformedUrl', () => {
  it('builds a Cloudflare Image Transformations URL', () => {
    expect(transformedUrl(photo, 320)).toBe(`/cdn-cgi/image/width=320,quality=80,format=auto,fit=scale-down/${photo}`)
  })
})
