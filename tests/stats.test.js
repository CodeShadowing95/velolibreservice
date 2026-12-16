import { describe, expect, it } from 'vitest'
import { companyStats, percent, sortCompanies } from '../src/lib/stats'
import { station } from './helpers'

describe('companyStats', () => {
  it('additionne vélos, électriques et places des stations ouvertes', () => {
    const s = companyStats([
      station({ bikes: 6, elec: 2, stands: 4 }),
      station({ bikes: 0, elec: 0, stands: 10 }),
      station({ bikes: 9, elec: 9, stands: 1, open: false }),
    ])
    expect(s).toMatchObject({ count: 3, open: 2, bikes: 6, elec: 2, stands: 14, emptyStations: 1 })
    expect(s.elecShare).toBeCloseTo(1 / 3)
    expect(s.emptyRate).toBe(0.5)
    expect(s.fill).toBeCloseTo(0.3)
  })
  it('ne divise jamais par zéro', () => {
    expect(companyStats([])).toMatchObject({ count: 0, elecShare: 0, emptyRate: 0, fill: 0 })
  })
})

describe('percent', () => {
  it('arrondit au pourcent', () => expect(percent(0.126)).toBe('13 %'))
})

describe('sortCompanies', () => {
  const list = [
    { company: 'Villo!', count: 344, emptyRate: 0.1 },
    { company: "Vélo'v", count: 457, emptyRate: 0.2 },
    { company: 'Sevici', count: 237, emptyRate: 0.1 },
  ]
  it('trie par colonne numérique, décroissant par défaut', () => {
    expect(sortCompanies(list, 'count').map((c) => c.count)).toEqual([457, 344, 237])
    expect(sortCompanies(list, 'count', 'asc').map((c) => c.count)).toEqual([237, 344, 457])
  })
  it('départage les égalités par ordre alphabétique', () => {
    expect(sortCompanies(list, 'emptyRate', 'asc').map((c) => c.company)).toEqual(['Sevici', 'Villo!', "Vélo'v"])
  })
  it('trie par nom sans modifier la liste d’origine', () => {
    expect(sortCompanies(list, 'company', 'asc')[0].company).toBe('Sevici')
    expect(list[0].company).toBe('Villo!')
  })
})
