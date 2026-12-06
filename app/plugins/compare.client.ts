import { useCompareStore } from '~/stores/compare'

// Restores the saved comparison and keeps it in sync with localStorage and across tabs
export default defineNuxtPlugin(() => {
  const compare = useCompareStore()
  compare.hydrate()

  compare.$subscribe(() => compare.persist(), { detached: true })

  window.addEventListener('storage', (event) => {
    if (event.key === 'ranti-compare-v1') compare.hydrate()
  })
})
