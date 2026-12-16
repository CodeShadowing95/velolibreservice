// Chiffres d'une compagnie calculés à partir de ses stations, pour l'accueil
// et la comparaison.
export function companyStats(stations) {
  let bikes = 0, elec = 0, stands = 0, emptyStations = 0, open = 0
  for (const s of stations) {
    if (!s.open) continue
    open += 1
    bikes += s.bikes
    elec += s.elec
    stands += s.stands
    if (s.bikes === 0) emptyStations += 1
  }
  const ratio = (a, b) => (b > 0 ? a / b : 0)
  return {
    count: stations.length,
    open,
    bikes,
    elec,
    stands,
    emptyStations,
    elecShare: ratio(elec, bikes), // part de vélos électriques parmi les vélos disponibles
    emptyRate: ratio(emptyStations, open), // part de stations ouvertes sans aucun vélo
    fill: ratio(bikes, bikes + stands), // taux de remplissage des bornes
  }
}

export const percent = (x) => `${Math.round(x * 100)} %`

// Tri d'un tableau de compagnies par colonne ; les égalités gardent l'ordre alphabétique.
export function sortCompanies(list, key, dir = 'desc') {
  const sign = dir === 'asc' ? 1 : -1
  const val = (c) => (key === 'company' ? c.company : c[key] ?? 0)
  return [...list].sort((a, b) => {
    const x = val(a), y = val(b)
    const cmp = typeof x === 'string' ? x.localeCompare(y, 'fr') : x - y
    return cmp * sign || a.company.localeCompare(b.company, 'fr')
  })
}
