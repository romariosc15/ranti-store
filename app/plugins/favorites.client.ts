import { FAVORITES_STORAGE_KEY, useFavoritesStore } from '~/stores/favorites'

// Restores the saved favorites and keeps them in sync with localStorage and across tabs
export default defineNuxtPlugin(() => {
  const favorites = useFavoritesStore()
  favorites.hydrate()

  favorites.$subscribe(() => favorites.persist(), { detached: true })

  window.addEventListener('storage', (event) => {
    if (event.key === FAVORITES_STORAGE_KEY) favorites.hydrate()
  })
})
