import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchAllStations, fetchContracts, normalizeStation } from '../lib/api'
import { CITY_META, cityLabel, companyLabel } from '../lib/cities'

const REFRESH_MS = 60_000

// Charge une seule fois les contrats et toutes les stations (un appel chacun),
// puis rafraîchit la disponibilité toutes les 60 s tant que l'onglet est visible.
export function useBikeData() {
  const [contracts, setContracts] = useState([])
  const [stations, setStations] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)
  const ctrl = useRef(null)

  const load = useCallback(async (initial = false) => {
    ctrl.current?.abort()
    const c = new AbortController()
    ctrl.current = c
    try {
      const [rawContracts, rawStations] = await Promise.all([
        initial ? fetchContracts(c.signal) : Promise.resolve(null),
        fetchAllStations(c.signal),
      ])
      if (rawContracts) setContracts(rawContracts)
      setStations(rawStations.filter((s) => s.position).map(normalizeStation))
      setUpdatedAt(new Date())
      setStatus('ready')
      setError(null)
    } catch (e) {
      if (e.name === 'AbortError') return
      setError(e)
      setStatus((s) => (s === 'ready' ? 'ready' : 'error'))
    }
  }, [])

  useEffect(() => {
    load(true)
    let timer = setInterval(() => !document.hidden && load(false), REFRESH_MS)
    const onVisible = () => !document.hidden && load(false)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      ctrl.current?.abort()
    }
  }, [load])

  const byContract = useMemo(() => {
    const map = new Map()
    for (const s of stations) {
      if (!map.has(s.contract)) map.set(s.contract, [])
      map.get(s.contract).push(s)
    }
    return map
  }, [stations])

  // Liste des villes construite depuis l'API, enrichie des métadonnées locales.
  const cities = useMemo(() => {
    const names = new Set([...contracts.map((c) => c.name), ...byContract.keys()])
    return [...names]
      .map((name) => {
        const list = byContract.get(name) ?? []
        const meta = CITY_META[name] ?? {}
        let center = meta.center ?? null
        let box = null
        if (list.length) {
          const lngs = list.map((s) => s.lng).sort((a, b) => a - b)
          const lats = list.map((s) => s.lat).sort((a, b) => a - b)
          // Centre = médiane, robuste aux stations isolées ; emprise = 5e–95e centile.
          const q = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(p * arr.length))]
          center = [q(lngs, 0.5), q(lats, 0.5)]
          box = [[q(lngs, 0.05), q(lats, 0.05)], [q(lngs, 0.95), q(lats, 0.95)]]
        }
        const contract = contracts.find((c) => c.name === name)
        return {
          name,
          label: cityLabel(name),
          company: companyLabel(name, contract?.commercial_name),
          country: meta.country ?? contract?.country_code ?? '',
          count: list.length,
          bikes: list.reduce((n, s) => n + s.bikes, 0),
          center,
          box,
          empty: list.length === 0,
        }
      })
      .filter((c) => c.center)
      .sort((a, b) => Number(a.empty) - Number(b.empty) || b.count - a.count)
  }, [contracts, byContract])

  return { status, error, stations, byContract, cities, updatedAt, retry: () => load(true) }
}
