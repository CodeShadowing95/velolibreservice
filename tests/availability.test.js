import { describe, expect, it } from 'vitest'
import { amount, fallbackFor, levelOf, nearestWith, unit } from '../src/lib/availability'
import { east, station } from './helpers'

describe('amount', () => {
  it('compte les vélos, les vélos électriques ou les places selon le besoin', () => {
    const s = station({ bikes: 7, elec: 3, stands: 4 })
    expect(amount(s, 'velo')).toBe(7)
    expect(amount(s, 'velo', true)).toBe(3)
    expect(amount(s, 'place')).toBe(4)
  })
  it('vaut toujours zéro pour une station fermée', () => {
    expect(amount(station({ bikes: 9, open: false }), 'velo')).toBe(0)
    expect(amount(station({ stands: 9, open: false }), 'place')).toBe(0)
  })
})

describe('levelOf et unit', () => {
  it('classe la disponibilité en trois niveaux', () => {
    expect([0, 1, 4, 5, 30].map(levelOf)).toEqual(['vide', 'peu', 'peu', 'dispo', 'dispo'])
  })
  it('accorde le libellé', () => {
    expect(unit('velo', false, 1)).toBe('vélo')
    expect(unit('velo', true, 2)).toBe('vélos électriques')
    expect(unit('place', false, 3)).toBe('places')
  })
})

describe('nearestWith', () => {
  const here = [4.83, 45.76]
  const near = station({ ...east(100), bikes: 0 })
  const mid = station({ ...east(400), bikes: 3 })
  const far = station({ ...east(900), bikes: 12 })

  it('ignore les stations vides et renvoie la plus proche qui convient', () => {
    expect(nearestWith([far, near, mid], here).station).toBe(mid)
  })
  it('respecte le minimum demandé, la distance maximale et l’exclusion', () => {
    expect(nearestWith([near, mid, far], here, { min: 5 }).station).toBe(far)
    expect(nearestWith([near, mid, far], here, { min: 5, maxKm: 0.5 })).toBeNull()
    expect(nearestWith([near, mid, far], here, { exclude: mid.id }).station).toBe(far)
  })
  it('renvoie une liste triée par distance quand on en demande plusieurs', () => {
    const list = nearestWith([far, mid, near], here, { limit: 3 })
    expect(list.map((x) => x.station)).toEqual([mid, far])
    expect(list[0].km).toBeLessThan(list[1].km)
  })
})

describe('plan B (fallbackFor)', () => {
  const empty = station({ bikes: 0, stands: 20 })
  const one = station({ ...east(200), bikes: 1 })
  const ok = station({ ...east(500), bikes: 6 })
  const tooFar = station({ ...east(5000), bikes: 20 })

  it('ne propose rien si la station a au moins deux vélos', () => {
    expect(fallbackFor(ok, [empty, one, ok])).toBeNull()
  })
  it('propose la station la plus proche qui a au moins deux vélos', () => {
    expect(fallbackFor(empty, [empty, one, ok, tooFar]).station).toBe(ok)
    expect(fallbackFor(one, [empty, one, ok]).station).toBe(ok)
  })
  it('ne propose rien au-delà de 3 km', () => {
    expect(fallbackFor(empty, [empty, one, tooFar])).toBeNull()
  })
  it('suit le mode : une station pleine déclenche un plan B pour se garer', () => {
    const full = station({ bikes: 15, stands: 0 })
    const free = station({ ...east(300), bikes: 2, stands: 9 })
    expect(fallbackFor(full, [full, free], { mode: 'velo' })).toBeNull()
    expect(fallbackFor(full, [full, free], { mode: 'place' }).station).toBe(free)
  })
})
