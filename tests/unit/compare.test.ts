import { describe, expect, it } from 'vitest'
import { compareSpecs } from '../../shared/utils/compare'

describe('compareSpecs', () => {
  it('builds one row per spec, keeping the order they first appear in', () => {
    const rows = compareSpecs([
      { RAM: '16 GB', Pantalla: '14"' },
      { RAM: '8 GB', Batería: '12 h' },
    ])
    expect(rows.map(r => r.key)).toEqual(['RAM', 'Pantalla', 'Batería'])
  })

  it('flags rows whose values differ and keeps equal ones unflagged', () => {
    const rows = compareSpecs([
      { RAM: '16 GB', Peso: '1.3 kg' },
      { RAM: '32 GB', Peso: '1.3 kg' },
    ])
    expect(rows.find(r => r.key === 'RAM')?.differs).toBe(true)
    expect(rows.find(r => r.key === 'Peso')?.differs).toBe(false)
  })

  it('ignores case and surrounding spaces when comparing', () => {
    const [row] = compareSpecs([{ Conexión: 'Bluetooth 5.3' }, { Conexión: ' bluetooth 5.3 ' }])
    expect(row!.differs).toBe(false)
  })

  it('uses null for a missing spec and counts it as a difference', () => {
    const rows = compareSpecs([{ Gráfica: '8 GB dedicada' }, {}])
    expect(rows[0]).toEqual({ key: 'Gráfica', values: ['8 GB dedicada', null], differs: true })
  })

  it('returns no rows for products without specs', () => {
    expect(compareSpecs([{}, {}])).toEqual([])
  })
})
