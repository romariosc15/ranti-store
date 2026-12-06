import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { MAX_COMPARE } from '~~/shared/utils/compare'

export interface CompareItem {
  productId: number
  slug: string
  name: string
  image?: string
  categorySlug: string
  categoryName: string
}

export type ToggleResult = 'added' | 'removed' | 'full' | 'other-category'

const STORAGE_KEY = 'ranti-compare-v1'

/**
 * Products selected for comparison. Only products of the same category can be
 * compared (a laptop and a pair of headphones share no specs), up to MAX_COMPARE.
 */
export const useCompareStore = defineStore('compare', () => {
  const items = ref<CompareItem[]>([])

  const count = computed(() => items.value.length)
  const category = computed(() => items.value[0] ?? null)
  const isFull = computed(() => items.value.length >= MAX_COMPARE)

  function has(productId: number) {
    return items.value.some(i => i.productId === productId)
  }

  function toggle(item: CompareItem): ToggleResult {
    if (has(item.productId)) {
      remove(item.productId)
      return 'removed'
    }
    if (category.value && category.value.categorySlug !== item.categorySlug) return 'other-category'
    if (isFull.value) return 'full'
    items.value.push(item)
    return 'added'
  }

  /** Empties the comparison and starts a new one with this product. */
  function startWith(item: CompareItem) {
    items.value = [item]
  }

  function remove(productId: number) {
    items.value = items.value.filter(i => i.productId !== productId)
  }

  function clear() {
    items.value = []
  }

  // Browser persistence (the selection survives page reloads)
  function hydrate() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
      if (Array.isArray(saved)) items.value = saved.filter(isCompareItem).slice(0, MAX_COMPARE)
    }
    catch {
      items.value = []
    }
  }

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value))
  }

  return { items, count, category, isFull, has, toggle, startWith, remove, clear, hydrate, persist }
})

function isCompareItem(value: unknown): value is CompareItem {
  const v = value as CompareItem
  return typeof v === 'object' && v !== null
    && Number.isInteger(v.productId) && typeof v.slug === 'string' && typeof v.name === 'string'
    && typeof v.categorySlug === 'string' && typeof v.categoryName === 'string'
}
