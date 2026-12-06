import { useCartStore } from '~/stores/cart'

// Restores the saved cart and keeps it in sync with localStorage and across tabs
export default defineNuxtPlugin(() => {
  const cart = useCartStore()
  cart.hydrate()

  cart.$subscribe(() => cart.persist(), { detached: true })

  window.addEventListener('storage', (event) => {
    if (event.key === 'ranti-cart-v1') cart.hydrate()
  })
})
