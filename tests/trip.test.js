import { describe, expect, it, vi } from 'vitest'
import { east, station } from './helpers'

// Les itinéraires Mapbox sont simulés : aucun appel réseau pendant les tests.
vi.mock('../src/lib/mapboxApi', () => ({ directions: vi.fn() }))
const { directions } = await import('../src/lib/mapboxApi')
const { chooseStations, formatMin, planTrip, tripGeoJSON } = await import('../src/lib/trip')

const A = [4.83, 45.76]
const B = [4.86, 45.76] // environ 2,3 km à l'est
const at = (m, over) => station({ ...east(m), ...over })

describe('chooseStations', () => {
  it('prend un vélo près du départ et une place près de l’arrivée', () => {
    const start = at(100, { bikes: 6 })
    const end = at(2200, { bikes: 0, stands: 8 })
    const pick = chooseStations([start, end, at(1100, { bikes: 4, stands: 4 })], A, B, false)
    expect(pick.start.station).toBe(start)
    expect(pick.end.station).toBe(end)
  })
  it('écarte les stations sans vélo au départ et sans place à l’arrivée', () => {
    const emptyNear = at(50, { bikes: 0 })
    const start = at(300, { bikes: 3 })
    const fullNear = at(2300, { bikes: 9, stands: 0 })
    const end = at(2000, { bikes: 1, stands: 5 })
    const pick = chooseStations([emptyNear, start, fullNear, end], A, B, false)
    expect(pick.start.station).toBe(start)
    expect(pick.end.station).toBe(end)
  })
  it('ne compte que les vélos électriques quand le filtre est actif', () => {
    const mech = at(100, { bikes: 8, elec: 0 })
    const elec = at(400, { bikes: 2, elec: 2 })
    const end = at(2200, { stands: 6 })
    expect(chooseStations([mech, elec, end], A, B, true).start.station).toBe(elec)
  })
  it('renvoie null quand aucun couple de stations ne convient', () => {
    expect(chooseStations([at(100, { bikes: 0, stands: 0 })], A, B, false)).toBeNull()
    expect(chooseStations([], A, B, false)).toBeNull()
  })
})

describe('planTrip', () => {
  const stations = [at(100, { bikes: 6 }), at(2200, { bikes: 0, stands: 8 })]
  const args = { origin: { coord: A }, dest: { coord: B }, stations, elecOnly: false }

  it('assemble trois étapes : marche, vélo, marche', async () => {
    directions.mockImplementation(async (profile, from, to) => ({ coordinates: [from, to], distance: 1000, duration: profile === 'cycling' ? 300 : 120 }))
    const trip = await planTrip(args)
    expect(trip.legs.map((l) => l.kind)).toEqual(['walk', 'bike', 'walk'])
    expect(trip.duration).toBe(540)
    expect(trip.distance).toBe(3000)
    expect(directions.mock.calls.map((c) => c[0])).toEqual(['walking', 'cycling', 'walking'])
  })
  it('estime le trajet à vol d’oiseau si le service d’itinéraire échoue', async () => {
    directions.mockRejectedValue(new Error('403'))
    const trip = await planTrip(args)
    expect(trip.legs.every((l) => l.approx)).toBe(true)
    expect(trip.duration).toBeGreaterThan(0)
  })
  it('explique pourquoi aucun trajet n’est possible', async () => {
    await expect(planTrip({ ...args, stations: [] })).rejects.toThrow(/Aucune station avec un vélo/)
    await expect(planTrip({ ...args, stations: [at(100, { bikes: 5, stands: 0 })] })).rejects.toThrow(/place libre/)
    await expect(planTrip({ ...args, stations: [], elecOnly: true })).rejects.toThrow(/vélo électrique/)
  })
})

describe('tripGeoJSON', () => {
  const trip = { legs: [
    { kind: 'walk', coordinates: [[0, 0], [0, 0.001]] },
    { kind: 'bike', coordinates: [[0, 0.001], [0, 0.002], [0, 0.003]] },
    { kind: 'walk', coordinates: [[0, 0.003], [0, 0.004]] },
  ] }
  it('renvoie les trois étapes quand le tracé est complet', () => {
    expect(tripGeoJSON(trip).features.map((f) => f.properties.kind)).toEqual(['walk', 'bike', 'walk'])
  })
  it('tronque le tracé selon la progression de l’animation', () => {
    const half = tripGeoJSON(trip, 0.5).features
    expect(half.map((f) => f.properties.kind)).toEqual(['walk', 'bike'])
    const last = half[1].geometry.coordinates.at(-1)
    expect(last[1]).toBeCloseTo(0.002, 5)
  })
  it('est vide sans trajet ou à zéro', () => {
    expect(tripGeoJSON(null).features).toEqual([])
    expect(tripGeoJSON(trip, 0).features).toEqual([])
  })
})

describe('formatMin', () => {
  it('affiche des minutes puis des heures', () => {
    expect(formatMin(20)).toBe('1 min')
    expect(formatMin(17 * 60)).toBe('17 min')
    expect(formatMin(75 * 60)).toBe('1 h 15')
  })
})
