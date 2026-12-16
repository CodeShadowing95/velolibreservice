// Fabrique une station dans la forme produite par normalizeStation.
let n = 0
export function station(over = {}) {
  n += 1
  const bikes = over.bikes ?? (over.mech ?? 5) + (over.elec ?? 0)
  return {
    id: `lyon-${n}`, number: n, contract: 'lyon', name: `Station ${n}`, address: '',
    lng: 4.83, lat: 45.76, mech: bikes - (over.elec ?? 0), elec: 0, stands: 10, capacity: 20, open: true,
    ...over, bikes,
  }
}
// Décale un point d'environ `m` mètres vers l'est (à la latitude de Lyon).
export const east = (m, lat = 45.76, lng = 4.83) => ({ lat, lng: lng + m / 77_700 })
