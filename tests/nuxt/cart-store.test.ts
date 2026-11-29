import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { clampQuantity, useCartStore } from '~/stores/cart'

const laptop = { productId: 1, slug: 'andes-pro-14', name: 'Andes Pro 14', priceCents: 429900, stock: 3 }
const mouse = { productId: 2, slug: 'inti-mouse', name: 'Inti Mouse', priceCents: 5000, stock: 50 }

describe('clampQuantity', () => {
  it('limita por stock y por el máximo de 10 unidades', () => {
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

  it('agrega productos y calcula cantidad y subtotal', () => {
    const cart = useCartStore()
    cart.add(laptop, 1)
    cart.add(mouse, 2)

    expect(cart.count).toBe(3)
    expect(cart.subtotalCents).toBe(429900 + 2 * 5000)
  })

  it('suma unidades del mismo producto sin superar el stock', () => {
    const cart = useCartStore()
    cart.add(laptop, 2)
    const final = cart.add(laptop, 5)

    expect(final).toBe(3)
    expect(cart.items).toHaveLength(1)
  })

  it('quita el producto al poner cantidad 0', () => {
    const cart = useCartStore()
    cart.add(mouse, 2)
    cart.setQuantity(mouse.productId, 0)

    expect(cart.isEmpty).toBe(true)
  })

  it('no agrega productos agotados', () => {
    const cart = useCartStore()
    expect(cart.add({ ...laptop, stock: 0 })).toBe(0)
    expect(cart.isEmpty).toBe(true)
  })

  it('guarda y restaura desde localStorage, descartando datos corruptos', () => {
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
