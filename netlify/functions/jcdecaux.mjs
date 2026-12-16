// Proxy vers l'API JCDecaux : la clé reste côté serveur (variable JCDECAUX_API_KEY)
// et les réponses sont mises en cache 30 s sur le CDN de Netlify.
const ALLOWED = /^vls\/v3\/(contracts|stations)(\/\d+)?$/
const CONTRACT = /^[a-z0-9-]{1,40}$/

export default async (req) => {
  const url = new URL(req.url)
  const path = url.pathname.replace(/^\/api\/jcdecaux\/?/, '')

  if (req.method !== 'GET' || !ALLOWED.test(path)) {
    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { 'content-type': 'application/json' } })
  }

  // L'ancien nom VITE_JCDECAUX_API_KEY est lu ici, côté serveur uniquement : aucun code
  // du front ne le référence, donc Vite ne l'inclut pas dans le bundle.
  const key = process.env.JCDECAUX_API_KEY || process.env.VITE_JCDECAUX_API_KEY
  if (!key) {
    return new Response(JSON.stringify({ error: 'JCDECAUX_API_KEY manquante' }), { status: 500, headers: { 'content-type': 'application/json' } })
  }

  const upstream = new URL(`https://api.jcdecaux.com/${path}`)
  const contract = url.searchParams.get('contract')
  if (contract) {
    if (!CONTRACT.test(contract)) return new Response('Bad request', { status: 400 })
    upstream.searchParams.set('contract', contract)
  }
  upstream.searchParams.set('apiKey', key)

  try {
    const res = await fetch(upstream, { headers: { accept: 'application/json' } })
    const body = await res.text()
    return new Response(body, {
      status: res.status,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'public, max-age=30',
        'netlify-cdn-cache-control': 'public, max-age=30, stale-while-revalidate=60',
      },
    })
  } catch {
    return new Response(JSON.stringify({ error: 'API JCDecaux injoignable' }), { status: 502, headers: { 'content-type': 'application/json' } })
  }
}

export const config = { path: '/api/jcdecaux/*' }
