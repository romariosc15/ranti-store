import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { type CompareItem, useCompareStore } from '~/stores/compare'

const laptop = (id: number): CompareItem => ({
  productId: id,
  slug: `laptop-${id}`,
  name: `Laptop ${id}`,
  categorySlug: 'laptops',
  categoryName: 'Laptops',
})

const phone: CompareItem = {
  productId: 99,
  slug: 'kallpa-x5',
  name: 'Kallpa X5',
  categorySlug: 'celulares',
  categoryName: 'Celulares',
}

describe('useCompareStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('adds and removes a product when toggled', () => {
    const compare = useCompareStore()
    expect(compare.toggle(laptop(1))).toBe('added')
    expect(compare.has(1)).toBe(true)
    expect(compare.toggle(laptop(1))).toBe('removed')
    expect(compare.count).toBe(0)
  })

  it('only accepts products of the same category', () => {
    const compare = useCompareStore()
    compare.toggle(laptop(1))
    expect(compare.toggle(phone)).toBe('other-category')
    expect(compare.count).toBe(1)
  })

  it('accepts up to four products', () => {
    const compare = useCompareStore()
    for (const id of [1, 2, 3, 4]) expect(compare.toggle(laptop(id))).toBe('added')
    expect(compare.toggle(laptop(5))).toBe('full')
    expect(compare.count).toBe(4)
  })

  it('starts a new comparison with a product of another category', () => {
    const compare = useCompareStore()
    compare.toggle(laptop(1))
    compare.toggle(laptop(2))
    compare.startWith(phone)
    expect(compare.items).toEqual([phone])
    expect(compare.category?.categorySlug).toBe('celulares')
  })

  it('saves to and restores from localStorage, discarding corrupt data', () => {
    const compare = useCompareStore()
    compare.toggle(laptop(1))
    compare.toggle(laptop(2))
    compare.persist()

    setActivePinia(createPinia())
    const restored = useCompareStore()
    restored.hydrate()
    expect(restored.items.map(i => i.productId)).toEqual([1, 2])

    localStorage.setItem('ranti-compare-v1', '[{"productId":"x"}, 7]')
    restored.hydrate()
    expect(restored.count).toBe(0)
  })
})
