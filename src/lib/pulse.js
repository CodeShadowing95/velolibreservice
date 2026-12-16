// Données et rendu du « Pouls de la ville » : replay des relevés des dernières 24 h.
export const PULSE_SOURCE = 'pouls'
export const MIN_FRAMES = 6 // une heure de relevés avant d'ouvrir le replay
const WINDOW = 30 * 60 // le flux compare chaque station à son état 30 min plus tôt

export async function fetchPulse(contract, signal) {
  const res = await fetch(`/api/pouls/${contract}`, { signal, headers: { accept: 'application/json' } })
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) return { contract, numbers: [], frames: [], unavailable: true }
  return res.json()
}

// Valeur interpolée de chaque station à l'instant t (secondes).
export function sample(frames, t) {
  if (!frames.length) return []
  if (t <= frames[0].t) return frames[0].b
  const last = frames[frames.length - 1]
  if (t >= last.t) return last.b
  let lo = 0
  let hi = frames.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (frames[mid].t <= t) lo = mid
    else hi = mid
  }
  const a = frames[lo]
  const b = frames[hi]
  const f = (t - a.t) / (b.t - a.t)
  return a.b.map((v, i) => (v == null || b.b[i] == null ? v ?? b.b[i] : v + (b.b[i] - v) * f))
}

// Points de la carte à l'instant t : vélos garés (b) et variation sur 30 min (delta).
export function pulseFeatures(data, coords, t) {
  const now = sample(data.frames, t)
  const before = sample(data.frames, t - WINDOW)
  const features = []
  data.numbers.forEach((n, i) => {
    const c = coords.get(n)
    const b = now[i]
    if (!c || b == null) return
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: c },
      properties: { n, b: Math.round(b * 10) / 10, delta: Math.round(((b - (before[i] ?? b)) || 0) * 10) / 10 },
    })
  })
  return { type: 'FeatureCollection', features }
}

export const totals = (frames) => frames.map((f) => ({ t: f.t, v: f.b.reduce((s, x) => s + (x ?? 0), 0) }))

const SAUGE = '#2E6B5E'
const ABRICOT = '#E9A15E'

export const pulseFluxLayer = {
  id: 'pouls-flux',
  type: 'circle',
  source: PULSE_SOURCE,
  paint: {
    'circle-radius': ['interpolate', ['linear'], ['abs', ['get', 'delta']], 0, 0, 1, 10, 3, 20, 8, 36, 16, 52],
    'circle-color': ['case', ['<', ['get', 'delta'], 0], ABRICOT, SAUGE],
    'circle-opacity': ['interpolate', ['linear'], ['abs', ['get', 'delta']], 0, 0, 0.5, 0.2, 2, 0.45, 6, 0.65],
    'circle-blur': 0.6,
    'circle-pitch-alignment': 'map',
  },
}

export const pulseDotLayer = {
  id: 'pouls-point',
  type: 'circle',
  source: PULSE_SOURCE,
  paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'],
      10, ['+', 1.5, ['*', 0.5, ['sqrt', ['get', 'b']]]],
      14, ['+', 3, ['*', 1.5, ['sqrt', ['get', 'b']]]],
      16, ['+', 5, ['*', 2.4, ['sqrt', ['get', 'b']]]]],
    'circle-color': '#1F4C42',
    'circle-opacity': 0.85,
    'circle-stroke-color': '#FFFFFF',
    'circle-stroke-width': 1,
    'circle-pitch-alignment': 'map',
  },
}
