import { distanceKm } from './geo'

// « Ce dont j'ai besoin » à une station : un vélo (ou un vélo électrique) pour partir,
// une place libre pour arriver. Une station fermée ne compte jamais.
export function amount(s, mode = 'velo', elecOnly = false) {
  if (!s?.open) return 0
  if (mode === 'place') return s.stands
  return elecOnly ? s.elec : s.bikes
}

export const levelOf = (n) => (n === 0 ? 'vide' : n < 5 ? 'peu' : 'dispo')

export function unit(mode, elecOnly, n) {
  const p = n > 1 ? 's' : ''
  if (mode === 'place') return `place${p}`
  return elecOnly ? `vélo${p} électrique${p}` : `vélo${p}`
}

// Plan B : quand la station choisie n'a plus (ou presque plus) ce qu'on cherche,
// la station la plus proche, à 3 km au plus, qui en a au moins deux.
export function fallbackFor(selected, stations, { mode = 'velo', elecOnly = false } = {}) {
  if (!selected || amount(selected, mode, elecOnly) > 1) return null
  return nearestWith(stations, [selected.lng, selected.lat], { mode, elecOnly, exclude: selected.id, min: 2, maxKm: 3 })
}

// Stations les plus proches d'un point qui ont au moins `min` vélos (ou places).
export function nearestWith(stations, coord, { mode = 'velo', elecOnly = false, exclude = null, min = 1, limit = 1, maxKm = Infinity } = {}) {
  const out = []
  for (const s of stations) {
    if (s.id === exclude) continue
    const n = amount(s, mode, elecOnly)
    if (n < min) continue
    const km = distanceKm(coord, [s.lng, s.lat])
    if (km <= maxKm) out.push({ station: s, km, n })
  }
  out.sort((a, b) => a.km - b.km)
  return limit === 1 ? out[0] ?? null : out.slice(0, limit)
}
