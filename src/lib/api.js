// Toutes les requêtes passent par /api/jcdecaux : la clé est ajoutée côté serveur
// (fonction Netlify en production, proxy Vite en développement).
const BASE = '/api/jcdecaux'

async function getJSON(path, signal) {
  const res = await fetch(`${BASE}/${path}`, { signal, headers: { accept: 'application/json' } })
  if (!res.ok) throw new Error(`API JCDecaux : erreur ${res.status}`)
  return res.json()
}

export const fetchContracts = (signal) => getJSON('vls/v3/contracts', signal)
export const fetchAllStations = (signal) => getJSON('vls/v3/stations', signal)

const titleCase = (s) =>
  s
    .toLowerCase()
    .replace(/(^|[\s/'(-])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase())
    .replace(/\b(De|Du|Des|La|Le|Les|Et|Sur|Aux)\b/g, (w, _x, i) => (i === 0 ? w : w.toLowerCase()))

// Normalise une station de l'API v3 dans la forme utilisée par l'interface.
export function normalizeStation(s) {
  const a = s.mainStands?.availabilities ?? {}
  const mech = a.mechanicalBikes ?? 0
  const elec = a.electricalBikes ?? 0
  const bikes = a.bikes ?? mech + elec
  const open = s.status === 'OPEN'
  return {
    id: `${s.contractName}-${s.number}`,
    number: s.number,
    contract: s.contractName,
    name: titleCase(String(s.name).replace(/^\s*\d+\s*-\s*/, '')),
    address: s.address ? titleCase(s.address) : '',
    lng: s.position.longitude,
    lat: s.position.latitude,
    bikes,
    mech,
    elec,
    stands: a.stands ?? 0,
    capacity: s.totalStands?.capacity ?? s.mainStands?.capacity ?? 0,
    open,
    connected: !!s.connected,
    banking: !!s.banking,
    updatedAt: s.lastUpdate ?? null,
    level: !open || bikes === 0 ? 'vide' : bikes < 5 ? 'peu' : 'dispo',
  }
}
