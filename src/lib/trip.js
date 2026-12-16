import { distanceKm } from './geo'
import { nearestWith } from './availability'
import { directions } from './mapboxApi'

const WALK_KMH = 4.8
const BIKE_KMH = 15
const DETOUR = 1.25 // un trajet réel est ~25 % plus long qu'à vol d'oiseau

const coord = (s) => [s.lng, s.lat]

// Choisit le couple (station de départ avec un vélo, station d'arrivée avec une place)
// qui minimise le temps total estimé : marche + vélo + marche.
export function chooseStations(stations, origin, dest, elecOnly) {
  const starts = nearestWith(stations, origin, { mode: 'velo', elecOnly, limit: 4, maxKm: 3 })
  const ends = nearestWith(stations, dest, { mode: 'place', limit: 4, maxKm: 3 })
  let best = null
  for (const a of starts) {
    for (const b of ends) {
      if (a.station.id === b.station.id) continue
      const bike = (distanceKm(coord(a.station), coord(b.station)) * DETOUR) / BIKE_KMH
      // Un seul vélo restant : petite pénalité, il peut partir avant nous.
      const risk = a.n < 2 ? 3 / 60 : 0
      const cost = (a.km * DETOUR) / WALK_KMH + bike + (b.km * DETOUR) / WALK_KMH + risk
      if (!best || cost < best.cost) best = { start: a, end: b, cost }
    }
  }
  return best
}

const straight = (from, to, kmh) => {
  const km = distanceKm(from, to) * DETOUR
  return { coordinates: [from, to], distance: km * 1000, duration: (km / kmh) * 3600, approx: true }
}

export async function planTrip({ origin, dest, stations, elecOnly, signal }) {
  const pick = chooseStations(stations, origin.coord, dest.coord, elecOnly)
  if (!pick) {
    const why = !nearestWith(stations, origin.coord, { mode: 'velo', elecOnly, maxKm: 3 })
      ? `Aucune station avec ${elecOnly ? 'un vélo électrique' : 'un vélo'} à moins de 3 km du départ.`
      : "Aucune station avec une place libre à moins de 3 km de l'arrivée."
    throw new Error(why)
  }
  const s = coord(pick.start.station)
  const e = coord(pick.end.station)
  const [walk1, bike, walk2] = await Promise.all([
    directions('walking', origin.coord, s, signal).catch((err) => { if (signal?.aborted) throw err; return straight(origin.coord, s, WALK_KMH) }),
    directions('cycling', s, e, signal).catch((err) => { if (signal?.aborted) throw err; return straight(s, e, BIKE_KMH) }),
    directions('walking', e, dest.coord, signal).catch((err) => { if (signal?.aborted) throw err; return straight(e, dest.coord, WALK_KMH) }),
  ])
  const legs = [
    { kind: 'walk', ...walk1 },
    { kind: 'bike', ...bike },
    { kind: 'walk', ...walk2 },
  ]
  const directWalk = (distanceKm(origin.coord, dest.coord) * DETOUR) / WALK_KMH * 3600
  return {
    id: `${Date.now()}`,
    origin,
    dest,
    start: pick.start.station,
    end: pick.end.station,
    legs,
    duration: legs.reduce((t, l) => t + l.duration, 0),
    distance: legs.reduce((t, l) => t + l.distance, 0),
    directWalk,
  }
}

// GeoJSON des trois étapes, tronqué à `progress` (0 → 1) pour dessiner le trajet.
export function tripGeoJSON(trip, progress = 1) {
  if (!trip) return { type: 'FeatureCollection', features: [] }
  const segs = trip.legs.map((l) => {
    const c = l.coordinates
    const lens = [0]
    for (let i = 1; i < c.length; i++) lens.push(lens[i - 1] + distanceKm(c[i - 1], c[i]))
    return { leg: l, lens, total: lens[lens.length - 1] }
  })
  const total = segs.reduce((t, s) => t + s.total, 0)
  let budget = total * progress
  const features = []
  for (const { leg, lens, total: len } of segs) {
    if (budget <= 0) break
    const c = leg.coordinates
    let coords = c
    if (budget < len) {
      const k = lens.findIndex((x) => x >= budget)
      const f = (budget - lens[k - 1]) / (lens[k] - lens[k - 1] || 1)
      const p = [c[k - 1][0] + (c[k][0] - c[k - 1][0]) * f, c[k - 1][1] + (c[k][1] - c[k - 1][1]) * f]
      coords = [...c.slice(0, k), p]
    }
    budget -= len
    if (coords.length >= 2) features.push({ type: 'Feature', properties: { kind: leg.kind }, geometry: { type: 'LineString', coordinates: coords } })
  }
  return { type: 'FeatureCollection', features }
}

export const formatMin = (seconds) => {
  const m = Math.max(1, Math.round(seconds / 60))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
}
