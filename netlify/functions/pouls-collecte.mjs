// Toutes les 10 minutes, relève le nombre de vélos de chaque station et l'ajoute au
// fichier du jour (Netlify Blobs, magasin « pouls »). Sert au replay « Pouls de la ville ».
// Ne tourne que sur le déploiement de production (ou via « Run now » dans Netlify).
import { getStore } from '@netlify/blobs'

const KEEP_DAYS = 8

export default async () => {
  const key = process.env.JCDECAUX_API_KEY || process.env.VITE_JCDECAUX_API_KEY
  if (!key) { console.error('pouls-collecte : JCDECAUX_API_KEY manquante'); return }

  const res = await fetch(`https://api.jcdecaux.com/vls/v3/stations?apiKey=${encodeURIComponent(key)}`)
  if (!res.ok) { console.error(`pouls-collecte : API JCDecaux ${res.status}`); return }
  const all = await res.json()

  const t = Math.floor(Date.now() / 1000)
  const day = new Date(t * 1000).toISOString().slice(0, 10)
  const groups = new Map()
  for (const s of all) {
    if (!groups.has(s.contractName)) groups.set(s.contractName, [])
    groups.get(s.contractName).push(s)
  }

  const store = getStore('pouls')
  await Promise.all([...groups].map(async ([contract, list]) => {
    const k = `jour/${day}/${contract}`
    const doc = (await store.get(k, { type: 'json' })) ?? { contract, day, numbers: [], frames: [] }
    const index = new Map(doc.numbers.map((n, i) => [n, i]))
    const b = new Array(doc.numbers.length).fill(null)
    for (const s of list) {
      let i = index.get(s.number)
      if (i === undefined) { i = doc.numbers.push(s.number) - 1; index.set(s.number, i); b.push(null) }
      b[i] = s.status === 'OPEN' ? (s.mainStands?.availabilities?.bikes ?? 0) : 0
    }
    doc.frames.push({ t, b })
    await store.setJSON(k, doc)
  }))

  // Ménage : supprime le jour qui sort de la fenêtre de conservation.
  const old = new Date((t - KEEP_DAYS * 86400) * 1000).toISOString().slice(0, 10)
  const { blobs } = await store.list({ prefix: `jour/${old}/` })
  await Promise.all(blobs.map((x) => store.delete(x.key)))
  console.log(`pouls-collecte : ${groups.size} réseaux, ${all.length} stations`)
}

export const config = { schedule: '*/10 * * * *' }
