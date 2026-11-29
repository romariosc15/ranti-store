import { useCartStore } from '~/stores/cart'

// Restaura el carrito guardado y lo sincroniza con localStorage y entre pestañas
export default defineNuxtPlugin(() => {
  const cart = useCartStore()
  cart.hydrate()

  cart.$subscribe(() => cart.persist(), { detached: true })

  window.addEventListener('storage', (event) => {
    if (event.key === 'ranti-cart-v1') cart.hydrate()
  })
})
