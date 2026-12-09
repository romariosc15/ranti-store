import { describe, expect, it } from 'vitest'
import { isLowStock, LOW_STOCK_THRESHOLD, lowStockChanges, waitingLabel } from '../../shared/utils/stock'

describe('isLowStock', () => {
  it(`counts ${LOW_STOCK_THRESHOLD} units or fewer as low`, () => {
    expect(isLowStock(0)).toBe(true)
    expect(isLowStock(LOW_STOCK_THRESHOLD)).toBe(true)
    expect(isLowStock(LOW_STOCK_THRESHOLD + 1)).toBe(false)
  })
})

describe('lowStockChanges', () => {
  it('reports only products that were not reported yet', () => {
    expect(lowStockChanges([1, 2, 3], [2])).toEqual({ toReport: [1, 3], recovered: [] })
  })

  it('forgets reported products that are no longer low', () => {
    expect(lowStockChanges([2], [2, 5])).toEqual({ toReport: [], recovered: [5] })
  })

  it('does nothing when everything is already up to date', () => {
    expect(lowStockChanges([], [])).toEqual({ toReport: [], recovered: [] })
    expect(lowStockChanges([4], [4])).toEqual({ toReport: [], recovered: [] })
  })
})

describe('waitingLabel', () => {
  it('uses singular and plural', () => {
    expect(waitingLabel(1)).toBe('1 persona espera')
    expect(waitingLabel(3)).toBe('3 personas esperan')
  })
})
