import { describe, expect, it } from 'vitest'
import { normalize, search } from '../src/lib/search'
import { station } from './helpers'

const stations = [
  station({ name: 'Hôtel de Ville', address: 'Rue Joseph Serlin' }),
  station({ name: 'Bellecour / République', address: 'Place Bellecour' }),
  station({ name: 'Opéra', address: '' }),
]
const companies = [
  { name: 'lyon', company: "Vélo'v", label: 'Lyon', count: 457 },
  { name: 'bruxelles', company: 'Villo!', label: 'Bruxelles', count: 344 },
  { name: 'seville', company: 'Sevici', label: 'Séville', count: 237 },
  { name: 'rouen', company: "Cy'clic", label: 'Rouen', count: 0, empty: true },
]
const opts = { stations, companies, current: 'lyon' }

describe('normalize', () => {
  it('retire les accents et la casse', () => {
    expect(normalize('Hôtel de Ville')).toBe('hotel de ville')
    expect(normalize(undefined)).toBe('')
  })
})

describe('search', () => {
  it('ne cherche pas en dessous de deux caractères', () => {
    expect(search('h', opts)).toEqual([])
    expect(search('  ', opts)).toEqual([])
  })
  it('trouve une station sans tenir compte des accents ni de la casse', () => {
    expect(search('hotel', opts).map((r) => r.label)).toEqual(['Hôtel de Ville'])
    expect(search('OPERA', opts)[0].sub).toBe('Adresse non renseignée')
  })
  it('cherche aussi dans l’adresse', () => {
    expect(search('serlin', opts)[0].label).toBe('Hôtel de Ville')
  })
  it('trouve une compagnie par son nom ou par sa ville', () => {
    expect(search('villo', opts)[0]).toMatchObject({ type: 'city', label: 'Villo!', sub: 'Bruxelles · 344 stations' })
    expect(search('seville', opts)[0].label).toBe('Sevici')
  })
  it('ne propose pas la compagnie déjà affichée', () => {
    expect(search('velo', opts).some((r) => r.key === 'lyon')).toBe(false)
  })
  it('signale une compagnie sans données comme non sélectionnable', () => {
    expect(search('rouen', opts)[0]).toMatchObject({ disabled: true, sub: 'Rouen · pas de données en ce moment' })
  })
  it('liste les stations avant les compagnies et limite le nombre de résultats', () => {
    const many = Array.from({ length: 12 }, (_, i) => station({ name: `Sevigne ${i}` }))
    const res = search('sevi', { ...opts, stations: many })
    expect(res.slice(0, 7).every((r) => r.type === 'station')).toBe(true)
    expect(res).toHaveLength(8)
    expect(res[7].label).toBe('Sevici')
  })
})
