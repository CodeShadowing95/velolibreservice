// Renvoie les relevés des dernières 24 h d'un réseau : { contract, numbers, frames: [{ t, b }] }.
// `b[i]` = vélos à la station `numbers[i]` à l'instant `t` (secondes Unix).
import { getStore } from '@netlify/blobs'

const CONTRACT = /^[a-z0-9-]{1,40}$/
const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...extra } })

export default async (req, context) => {
  const contract = context?.params?.contract ?? new URL(req.url).pathname.split('/').pop()
  if (!CONTRACT.test(contract ?? '')) return json({ error: 'Réseau inconnu' }, 400)

  const now = Math.floor(Date.now() / 1000)
  const days = [now - 86400, now].map((t) => new Date(t * 1000).toISOString().slice(0, 10))
  const store = getStore('pouls')
  const docs = (await Promise.all(days.map((d) => store.get(`jour/${d}/${contract}`, { type: 'json' })))).filter(Boolean)

  const numbers = []
  const idx = new Map()
  for (const d of docs) for (const n of d.numbers) if (!idx.has(n)) { idx.set(n, numbers.length); numbers.push(n) }

  const frames = []
  for (const d of docs) {
    for (const f of d.frames) {
      if (f.t < now - 86400) continue
      const b = new Array(numbers.length).fill(null)
      d.numbers.forEach((n, i) => { b[idx.get(n)] = f.b[i] ?? null })
      frames.push({ t: f.t, b })
    }
  }
  frames.sort((a, c) => a.t - c.t)

  return json({ contract, numbers, frames }, 200, {
    'cache-control': 'public, max-age=120',
    'netlify-cdn-cache-control': 'public, max-age=300, stale-while-revalidate=600',
  })
}

export const config = { path: '/api/pouls/:contract' }
