import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ProductCard from '~/components/ProductCard.vue'
import type { ProductSummary } from '~/services/catalog'

const product: ProductSummary = {
  id: 1,
  slug: 'andes-pro-14',
  name: 'Andes Pro 14',
  price_cents: 429900,
  compare_at_cents: 479900,
  stock: 3,
  images: [],
  category: { slug: 'laptops', name: 'Laptops' },
  brand: { slug: 'andes', name: 'Andes Tech' },
}

describe('ProductCard', () => {
  // La tarjeta usa el store del carrito (botón "Agregar al carrito")
  beforeEach(() => setActivePinia(createPinia()))

  it('muestra nombre, marca, precio y descuento', async () => {
    const wrapper = await mountSuspended(ProductCard, { props: { product } })
    const text = wrapper.text()

    expect(text).toContain('Andes Pro 14')
    expect(text).toContain('Andes Tech')
    expect(text).toMatch(/4,299\.00/)
    expect(text).toContain('-10%')
  })

  it('enlaza a la ficha del producto', async () => {
    const wrapper = await mountSuspended(ProductCard, { props: { product } })
    expect(wrapper.find('a').attributes('href')).toBe('/productos/andes-pro-14')
  })

  it('indica cuando está agotado', async () => {
    const wrapper = await mountSuspended(ProductCard, { props: { product: { ...product, stock: 0 } } })
    expect(wrapper.text()).toContain('Agotado')
  })
})
