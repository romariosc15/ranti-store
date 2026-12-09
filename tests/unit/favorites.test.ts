import { describe, expect, it } from 'vitest'
import { MAX_FAVORITES, parseFavorites, toggleFavorite } from '../../shared/utils/favorites'

describe('parseFavorites', () => {
  it('keeps valid ids once, in order', () => {
    expect(parseFavorites('[3, 1, 3, 2]')).toEqual([3, 1, 2])
  })

  it('drops anything that is not a positive integer id', () => {
    expect(parseFavorites('[1, "2", -3, 4.5, null, {"id": 5}, 6]')).toEqual([1, 6])
  })

  it('returns an empty list for missing or broken data', () => {
    expect(parseFavorites(null)).toEqual([])
    expect(parseFavorites('not json')).toEqual([])
    expect(parseFavorites('{"ids": [1]}')).toEqual([])
  })

  it(`keeps at most ${MAX_FAVORITES} products`, () => {
    const many = JSON.stringify(Array.from({ length: MAX_FAVORITES + 5 }, (_, i) => i + 1))
    expect(parseFavorites(many)).toHaveLength(MAX_FAVORITES)
  })
})

describe('toggleFavorite', () => {
  it('adds new products first and removes saved ones', () => {
    const saved = toggleFavorite([1, 2], 3)
    expect(saved).toEqual([3, 1, 2])
    expect(toggleFavorite(saved, 1)).toEqual([3, 2])
  })

  it('drops the oldest product when the list is full', () => {
    const full = Array.from({ length: MAX_FAVORITES }, (_, i) => i + 1)
    const next = toggleFavorite(full, 999)
    expect(next[0]).toBe(999)
    expect(next).toHaveLength(MAX_FAVORITES)
    expect(next).not.toContain(MAX_FAVORITES)
  })
})
