import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { clampQuantity, useCartStore } from '~/stores/cart'

const laptop = { productId: 1, slug: 'andes-pro-14', name: 'Andes Pro 14', priceCents: 429900, stock: 3 }
const mouse = { productId: 2, slug: 'inti-mouse', name: 'Inti Mouse', priceCents: 5000, stock: 50 }

describe('clampQuantity', () => {
  it('limits by stock and by the 10-unit maximum', () => {
    expect(clampQuantity(5, 3)).toBe(3)
    expect(clampQuantity(25, 100)).toBe(10)
    expect(clampQuantity(-1, 5)).toBe(0)
  })
})

describe('useCartStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('adds products and computes count and subtotal', () => {
    const cart = useCartStore()
    cart.add(laptop, 1)
    cart.add(mouse, 2)

    expect(cart.count).toBe(3)
    expect(cart.subtotalCents).toBe(429900 + 2 * 5000)
  })

  it('adds units of the same product without exceeding the stock', () => {
    const cart = useCartStore()
    cart.add(laptop, 2)
    const final = cart.add(laptop, 5)

    expect(final).toBe(3)
    expect(cart.items).toHaveLength(1)
  })

  it('removes the product when the quantity is set to 0', () => {
    const cart = useCartStore()
    cart.add(mouse, 2)
    cart.setQuantity(mouse.productId, 0)

    expect(cart.isEmpty).toBe(true)
  })

  it('does not add sold-out products', () => {
    const cart = useCartStore()
    expect(cart.add({ ...laptop, stock: 0 })).toBe(0)
    expect(cart.isEmpty).toBe(true)
  })

  it('saves to and restores from localStorage, discarding corrupt data', () => {
    const cart = useCartStore()
    cart.add(mouse, 2)
    cart.persist()

    setActivePinia(createPinia())
    const restored = useCartStore()
    restored.hydrate()
    expect(restored.count).toBe(2)

    localStorage.setItem('ranti-cart-v1', '[{"productId":"x"}, 42]')
    restored.hydrate()
    expect(restored.isEmpty).toBe(true)
  })
})
