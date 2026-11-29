import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { MAX_QTY_PER_ITEM } from '~~/shared/schemas/checkout'

export interface CartItem {
  productId: number
  slug: string
  name: string
  priceCents: number
  image?: string
  stock: number
  quantity: number
}

const STORAGE_KEY = 'ranti-cart-v1'

/** Cantidad permitida: entre 0 y el menor entre el stock y el máximo por producto. */
export function clampQuantity(quantity: number, stock: number): number {
  const max = Math.min(stock, MAX_QTY_PER_ITEM)
  return Math.max(0, Math.min(Math.floor(quantity), max))
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([])

  const count = computed(() => items.value.reduce((n, i) => n + i.quantity, 0))
  const subtotalCents = computed(() => items.value.reduce((s, i) => s + i.priceCents * i.quantity, 0))
  const isEmpty = computed(() => items.value.length === 0)

  function find(productId: number) {
    return items.value.find(i => i.productId === productId)
  }

  /** Agrega unidades; devuelve la cantidad final en el carrito. */
  function add(product: Omit<CartItem, 'quantity'>, quantity = 1): number {
    const existing = find(product.productId)
    if (existing) {
      // Actualiza precio y stock por si cambiaron desde que se agregó
      Object.assign(existing, product)
      existing.quantity = clampQuantity(existing.quantity + quantity, product.stock)
      return existing.quantity
    }
    const qty = clampQuantity(quantity, product.stock)
    if (qty > 0) items.value.push({ ...product, quantity: qty })
    return qty
  }

  function setQuantity(productId: number, quantity: number) {
    const item = find(productId)
    if (!item) return
    const qty = clampQuantity(quantity, item.stock)
    if (qty === 0) remove(productId)
    else item.quantity = qty
  }

  function remove(productId: number) {
    items.value = items.value.filter(i => i.productId !== productId)
  }

  function clear() {
    items.value = []
  }

  // Persistencia en el navegador (el carrito sobrevive a recargas)
  function hydrate() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
      if (Array.isArray(saved)) items.value = saved.filter(isCartItem)
    }
    catch {
      items.value = []
    }
  }

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value))
  }

  return { items, count, subtotalCents, isEmpty, find, add, setQuantity, remove, clear, hydrate, persist }
})

function isCartItem(value: unknown): value is CartItem {
  const v = value as CartItem
  return typeof v === 'object' && v !== null
    && Number.isInteger(v.productId) && typeof v.name === 'string' && typeof v.slug === 'string'
    && Number.isInteger(v.priceCents) && Number.isInteger(v.quantity) && v.quantity > 0
    && Number.isInteger(v.stock)
}
