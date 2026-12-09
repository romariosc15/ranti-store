import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { parseFavorites, toggleFavorite } from '~~/shared/utils/favorites'

export const FAVORITES_STORAGE_KEY = 'ranti-favorites-v1'

/** Products the visitor saved with the heart button (no account needed). */
export const useFavoritesStore = defineStore('favorites', () => {
  const ids = ref<number[]>([])

  const count = computed(() => ids.value.length)

  function has(productId: number) {
    return ids.value.includes(productId)
  }

  /** Returns true when the product ends up saved. */
  function toggle(productId: number): boolean {
    ids.value = toggleFavorite(ids.value, productId)
    return has(productId)
  }

  function remove(productId: number) {
    ids.value = ids.value.filter(id => id !== productId)
  }

  function clear() {
    ids.value = []
  }

  // Browser persistence (the list survives page reloads)
  function hydrate() {
    ids.value = parseFavorites(localStorage.getItem(FAVORITES_STORAGE_KEY))
  }

  function persist() {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids.value))
  }

  return { ids, count, has, toggle, remove, clear, hydrate, persist }
})
