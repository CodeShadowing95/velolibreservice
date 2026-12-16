// Couches Mapbox des stations : rendu GPU (cercles + nombres) au lieu de marqueurs DOM.
export const SOURCE_ID = 'stations'
export const FONT = ['DIN Pro Bold', 'Arial Unicode MS Bold']
const SAUGE = '#2E6B5E'
const ABRICOT = '#E9A15E'
const ENCRE = '#17212B'
const GALET = '#9AA3AD'
const ARDOISE = '#5B6673'
const WAVE_KM = 0.5

// Facteur 0 → 1 d'apparition d'une station : la « vague » part du centre de la ville.
const reveal = (front) => ['max', 0, ['min', 1, ['/', ['-', front, ['get', 'd']], WAVE_KM]]]

export const dotRadius = (front = 1e9) => {
  const f = reveal(front)
  return ['interpolate', ['linear'], ['zoom'], 9, ['*', 3, f], 12, ['*', 8, f], 13.5, ['*', 13, f], 16, ['*', 17, f]]
}
export const countOpacity = (front = 1e9) => ['interpolate', ['linear'], ['zoom'], 12.6, 0, 13.2, reveal(front)]

export const clusterLayer = {
  id: 'clusters',
  type: 'circle',
  source: SOURCE_ID,
  filter: ['has', 'point_count'],
  paint: {
    'circle-color': SAUGE,
    'circle-opacity': 0.16,
    'circle-stroke-color': SAUGE,
    'circle-stroke-width': 2,
    'circle-radius': ['step', ['get', 'point_count'], 18, 20, 24, 80, 32, 250, 40],
  },
}

export const clusterCountLayer = {
  id: 'cluster-count',
  type: 'symbol',
  source: SOURCE_ID,
  filter: ['has', 'point_count'],
  layout: {
    'text-field': ['to-string', ['get', 'point_count']],
    'text-font': FONT,
    'text-size': 13,
    'text-allow-overlap': true,
  },
  paint: { 'text-color': '#1F4C42' },
}

export const dotLayer = (selectedId) => ({
  id: 'station-dot',
  type: 'circle',
  source: SOURCE_ID,
  filter: ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'id'], selectedId ?? '']],
  paint: {
    'circle-radius': dotRadius(),
    'circle-color': ['match', ['get', 'level'], 'dispo', SAUGE, 'peu', ABRICOT, '#FFFFFF'],
    'circle-stroke-color': ['match', ['get', 'level'], 'vide', GALET, '#FFFFFF'],
    'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 10, 1, 13, 2],
    'circle-pitch-alignment': 'map',
  },
})

export const countLayer = (selectedId) => ({
  id: 'station-count',
  type: 'symbol',
  source: SOURCE_ID,
  minzoom: 12.5,
  filter: ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'id'], selectedId ?? '']],
  layout: {
    'text-field': ['to-string', ['get', 'bikes']],
    'text-font': FONT,
    'text-size': ['interpolate', ['linear'], ['zoom'], 13, 11, 16, 14],
    'text-allow-overlap': true,
    'text-ignore-placement': true,
  },
  paint: {
    'text-color': ['match', ['get', 'level'], 'dispo', '#FFFFFF', 'peu', ENCRE, ARDOISE],
    'text-opacity': countOpacity(),
  },
})

// Fait apparaître les stations en vague, du centre vers l'extérieur (≈ 900 ms).
export function playWave(map, maxKm, { reduced = false } = {}) {
  if (!map?.getLayer('station-dot')) return () => {}
  const end = () => {
    if (!map.getLayer('station-dot')) return
    map.setPaintProperty('station-dot', 'circle-radius', dotRadius())
    map.setPaintProperty('station-count', 'text-opacity', countOpacity())
  }
  if (reduced) { end(); return () => {} }
  const total = Math.min(maxKm, 8) + WAVE_KM
  const duration = 900
  const t0 = performance.now()
  let raf
  const ease = (t) => 1 - Math.pow(1 - t, 3)
  const step = (now) => {
    const t = Math.min(1, (now - t0) / duration)
    const front = t < 1 ? ease(t) * total : 1e9
    if (!map.getLayer('station-dot')) return
    map.setPaintProperty('station-dot', 'circle-radius', dotRadius(front))
    map.setPaintProperty('station-count', 'text-opacity', countOpacity(front))
    if (t < 1) raf = requestAnimationFrame(step)
  }
  map.setPaintProperty('station-dot', 'circle-radius', dotRadius(0))
  map.setPaintProperty('station-count', 'text-opacity', countOpacity(0))
  raf = requestAnimationFrame(step)
  return () => { cancelAnimationFrame(raf); end() }
}

export const MAP_STYLES = [
  { id: 'clair', label: 'Clair', url: 'mapbox://styles/mapbox/light-v11' },
  { id: 'rues', label: 'Rues', url: 'mapbox://styles/mapbox/streets-v12' },
  { id: 'sombre', label: 'Sombre', url: 'mapbox://styles/mapbox/dark-v11' },
  { id: 'satellite', label: 'Satellite', url: 'mapbox://styles/mapbox/satellite-streets-v12' },
  { id: '3d', label: '3D', url: 'mapbox://styles/mapbox/standard' },
]
