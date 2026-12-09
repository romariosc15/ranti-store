// Favorite products: only their ids are saved in the browser. Prices, stock and
// photos are always read fresh from the catalog when the list is shown.

export const MAX_FAVORITES = 60

/** Ids saved in localStorage, ignoring anything malformed or repeated. */
export function parseFavorites(raw: string | null): number[] {
  try {
    const saved: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(saved)) return []
    const ids = saved.filter((id): id is number => Number.isInteger(id) && id > 0)
    return [...new Set(ids)].slice(0, MAX_FAVORITES)
  }
  catch {
    return []
  }
}

/** Adds the product first (newest on top) or removes it if it was already saved. */
export function toggleFavorite(ids: number[], productId: number): number[] {
  if (ids.includes(productId)) return ids.filter(id => id !== productId)
  return [productId, ...ids].slice(0, MAX_FAVORITES)
}
