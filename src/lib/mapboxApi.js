// Appels directs aux API Mapbox (géocodage et itinéraires) avec le jeton public,
// restreint par URL dans le tableau de bord Mapbox.
import { MAPBOX_TOKEN } from './env'

const API = 'https://api.mapbox.com'

// Géocodage v5 (mapbox.places) : la v6 refuse les jetons restreints par URL (403).
export async function geocode(q, { proximity, bbox, signal } = {}) {
  const u = new URL(`${API}/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json`)
  u.searchParams.set('language', 'fr')
  u.searchParams.set('limit', '5')
  u.searchParams.set('autocomplete', 'true')
  if (proximity) u.searchParams.set('proximity', proximity.join(','))
  if (bbox) u.searchParams.set('bbox', bbox.flat().join(','))
  u.searchParams.set('access_token', MAPBOX_TOKEN)
  const res = await fetch(u, { signal })
  if (!res.ok) throw new Error(`Géocodage : erreur ${res.status}`)
  const json = await res.json()
  return (json.features ?? []).map((f) => ({
    id: f.id,
    label: f.text ?? f.place_name,
    sub: f.place_name?.startsWith(f.text) ? f.place_name.slice(f.text.length).replace(/^,\s*/, '') : f.place_name ?? '',
    coord: f.center,
  }))
}

// profile : walking | cycling
export async function directions(profile, from, to, signal) {
  const u = new URL(`${API}/directions/v5/mapbox/${profile}/${from.join(',')};${to.join(',')}`)
  u.searchParams.set('geometries', 'geojson')
  u.searchParams.set('overview', 'full')
  u.searchParams.set('access_token', MAPBOX_TOKEN)
  const res = await fetch(u, { signal })
  if (!res.ok) throw new Error(`Itinéraire : erreur ${res.status}`)
  const route = (await res.json()).routes?.[0]
  if (!route) throw new Error('Itinéraire introuvable')
  return { coordinates: route.geometry.coordinates, duration: route.duration, distance: route.distance }
}
