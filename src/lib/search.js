// Recherche de stations et de compagnies, insensible aux accents et à la casse.
export const normalize = (s) => String(s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

// Suggestions : d'abord les stations de la compagnie affichée, puis les autres
// compagnies trouvées par leur nom ou par leur ville.
export function search(query, { stations = [], companies = [], current = null, maxStations = 7, maxCompanies = 3 } = {}) {
  const q = normalize(query).trim()
  if (q.length < 2) return []
  const st = stations
    .filter((s) => normalize(`${s.name} ${s.address}`).includes(q))
    .slice(0, maxStations)
    .map((s) => ({ type: 'station', key: s.id, label: s.name, sub: s.address || 'Adresse non renseignée', item: s }))
  const ct = companies
    .filter((c) => c.name !== current && normalize(`${c.company} ${c.label}`).includes(q))
    .slice(0, maxCompanies)
    .map((c) => ({
      type: 'city',
      key: c.name,
      label: c.company,
      sub: c.empty ? `${c.label} · pas de données en ce moment` : `${c.label} · ${c.count} stations`,
      item: c,
      disabled: !!c.empty,
    }))
  return [...st, ...ct]
}
