const R = 6371

// Distance à vol d'oiseau en kilomètres entre deux points [lng, lat].
export function distanceKm([lng1, lat1], [lng2, lat2]) {
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

// Durée d'un vol flyTo, proportionnelle au logarithme de la distance :
// environ 1,2 s pour un quartier, plafonnée à 3,2 s pour un autre continent.
export function flightDuration(km) {
  const ms = 1200 + 520 * Math.log10(1 + km / 2)
  return Math.round(Math.min(3200, Math.max(1200, ms)))
}

export function formatKm(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`
  return `${Math.round(km).toLocaleString('fr-FR')} km`
}

export function bounds(points) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [x, y] of points) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  return [[minX, minY], [maxX, maxY]]
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
