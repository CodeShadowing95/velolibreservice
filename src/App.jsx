import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import MapView from './components/MapView'
import Panel from './components/Panel'
import StationCard from './components/StationCard'
import MapControls from './components/MapControls'
import { MAPBOX_TOKEN } from './lib/env'
import { FlightBadge, Intro, Legend, Toast } from './components/Overlays'
import { useBikeData } from './hooks/useBikeData'
import { DEFAULT_CITY } from './lib/cities'
import { distanceKm, flightDuration, prefersReducedMotion } from './lib/geo'
import { dotRadius, MAP_STYLES, playWave } from './lib/mapLayers'

const HAS_TOKEN = !!MAPBOX_TOKEN
const isDesktop = () => window.matchMedia('(min-width: 768px)').matches

// Marges de caméra : la carte se centre dans la zone laissée libre par le panneau et la fiche.
const cameraPadding = (withCard) =>
  isDesktop()
    ? { left: 420, right: 90, top: 48, bottom: withCard ? 250 : 48 }
    : { left: 24, right: 72, top: 72, bottom: withCard ? 360 : 240 }

function readUrl() {
  const p = new URLSearchParams(window.location.search)
  return { ville: p.get('ville'), station: p.get('station') }
}

export default function App() {
  const mapRef = useRef(null)
  const { status, stations, byContract, cities, updatedAt, retry } = useBikeData()
  const initial = useMemo(readUrl, [])

  const [cityName, setCityName] = useState(initial.ville || DEFAULT_CITY)
  const [selectedId, setSelectedId] = useState(null)
  const [mapReady, setMapReady] = useState(false)
  const [flight, setFlight] = useState(null)
  const [waveCenter, setWaveCenter] = useState(null)
  const [styleId, setStyleId] = useState(() => localStorage.getItem('bm-style') || 'clair')
  const [panelOpen, setPanelOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [userPos, setUserPos] = useState(null)
  const [locating, setLocating] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const started = useRef(false)
  const stopWave = useRef(() => {})

  const city = cities.find((c) => c.name === cityName) ?? null
  const cityStations = byContract.get(cityName) ?? []
  // La station sélectionnée est relue à chaque rafraîchissement des données.
  const selected = selectedId ? stations.find((s) => s.id === selectedId) ?? null : null
  const styleUrl = (MAP_STYLES.find((s) => s.id === styleId) ?? MAP_STYLES[0]).url

  const getMap = () => mapRef.current?.getMap()

  const notify = useCallback((message) => {
    setToast(message)
    window.clearTimeout(notify.t)
    notify.t = window.setTimeout(() => setToast(null), 5000)
  }, [])

  // Vol vers une ville : durée selon la distance, puis apparition des stations en vague.
  const flyToCity = useCallback((c, then) => {
    const map = getMap()
    if (!map || !c?.center) return
    stopWave.current()
    const reduced = prefersReducedMotion()
    const km = distanceKm(map.getCenter().toArray(), c.center)
    const padding = cameraPadding(false)
    let target = { center: c.center, zoom: 13 }
    if (c.box) {
      const cam = map.cameraForBounds(c.box, { padding, maxZoom: 14 })
      if (cam) target = { center: cam.center, zoom: Math.max(11.8, cam.zoom) }
    }
    setWaveCenter(c.center)
    setFlight(km > 2 ? { label: c.label, km } : null)
    if (map.getLayer('station-dot') && !reduced) map.setPaintProperty('station-dot', 'circle-radius', dotRadius(0))
    map.flyTo({ ...target, padding, duration: reduced ? 0 : flightDuration(km), curve: 1.42, essential: false })
    map.once('moveend', () => {
      setFlight(null)
      const reach = c.box ? distanceKm(c.center, c.box[1]) : 5
      stopWave.current = playWave(map, reach, { reduced })
      then?.()
    })
  }, [])

  const focusStation = useCallback((s) => {
    const map = getMap()
    if (!map) return
    const km = distanceKm(map.getCenter().toArray(), [s.lng, s.lat])
    const camera = { center: [s.lng, s.lat], zoom: Math.max(map.getZoom(), 15), padding: cameraPadding(true), essential: false }
    if (km > 8) map.flyTo({ ...camera, duration: flightDuration(km), curve: 1.42 })
    else map.easeTo({ ...camera, duration: 900 })
  }, [])

  const selectStation = useCallback((s) => {
    if (!s) return
    stopWave.current()
    setSelectedId(s.id)
    if (s.contract !== cityName) {
      setCityName(s.contract)
      setWaveCenter([s.lng, s.lat])
    }
    focusStation(s)
    setPanelOpen(false)
  }, [cityName, focusStation])

  const chooseCity = useCallback((c) => {
    if (!c || c.empty) return
    setCityName(c.name)
    setSelectedId(null)
    setPanelOpen(false)
    flyToCity(c)
  }, [flyToCity])

  // Premier vol, depuis la vue d'Europe, dès que la carte et les données sont prêtes.
  useEffect(() => {
    if (started.current || !mapReady || status === 'loading') return
    started.current = true
    const c = cities.find((x) => x.name === cityName) ?? cities.find((x) => !x.empty)
    if (!c) return
    if (c.name !== cityName) setCityName(c.name)
    const target = initial.station && (byContract.get(c.name) ?? []).find((s) => String(s.number) === initial.station)
    window.setTimeout(() => flyToCity(c, target ? () => selectStation(target) : undefined), 350)
  }, [mapReady, status, cities, cityName, byContract, initial, flyToCity, selectStation])

  // URL partageable : ?ville=lyon&station=3011
  useEffect(() => {
    if (!started.current) return
    const p = new URLSearchParams()
    p.set('ville', cityName)
    if (selected) p.set('station', String(selected.number))
    window.history.replaceState(null, '', `${window.location.pathname}?${p}`)
  }, [cityName, selected])

  useEffect(() => {
    if (!selectedId) return
    const onKey = (e) => e.key === 'Escape' && setSelectedId(null)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [selectedId])

  useEffect(() => {
    const t = window.setTimeout(() => setTimedOut(true), 8000)
    return () => window.clearTimeout(t)
  }, [])

  const locate = () => {
    if (!navigator.geolocation) return notify("La géolocalisation n'est pas disponible sur cet appareil.")
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const p = [pos.coords.longitude, pos.coords.latitude]
        setUserPos(p)
        let best = null
        let bestKm = Infinity
        for (const s of stations) {
          if (s.level === 'vide') continue
          const d = distanceKm(p, [s.lng, s.lat])
          if (d < bestKm) { best = s; bestKm = d }
        }
        if (best && bestKm < 50) selectStation(best)
        else {
          getMap()?.flyTo({ center: p, zoom: 13, duration: 2000, essential: false })
          notify('Aucune station JCDecaux avec des vélos à moins de 50 km.')
        }
      },
      (err) => {
        setLocating(false)
        notify(err.code === 1 ? 'Autorisez la localisation pour trouver la station la plus proche.' : 'Position introuvable pour le moment.')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }

  const share = async (s) => {
    const url = `${window.location.origin}${window.location.pathname}?ville=${s.contract}&station=${s.number}`
    if (navigator.share) {
      try { await navigator.share({ title: `${s.name} · Bikemapper`, text: `${s.bikes} vélos disponibles`, url }); return 'shared' } catch { return null }
    }
    try { await navigator.clipboard.writeText(url); return 'copied' } catch { notify('Impossible de copier le lien.'); return null }
  }

  const changeStyle = (id) => {
    setStyleId(id)
    localStorage.setItem('bm-style', id)
  }

  const introDone = ((mapReady || !HAS_TOKEN) && status !== 'loading') || timedOut
  const dataError = status === 'error' ? 'Impossible de charger les stations JCDecaux.' : null

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#ECEAE4]">
      <MapView
        mapRef={mapRef}
        styleUrl={styleUrl}
        stations={stations}
        waveCenter={waveCenter}
        selected={selected}
        userPosition={userPos}
        onSelect={selectStation}
        onLoad={() => setMapReady(true)}
      />

      <Panel
        key={cityName}
        city={city}
        cities={cities}
        stations={cityStations}
        selected={selected}
        status={status}
        updatedAt={updatedAt}
        onCity={chooseCity}
        onSelect={selectStation}
        expanded={panelOpen}
        onToggle={() => setPanelOpen((v) => !v)}
      />

      <MapControls
        onZoomIn={() => getMap()?.zoomIn({ duration: 400 })}
        onZoomOut={() => getMap()?.zoomOut({ duration: 400 })}
        onLocate={locate}
        locating={locating}
        onRecenter={() => { setSelectedId(null); flyToCity(city) }}
        styleId={styleId}
        onStyle={changeStyle}
        hiddenOnMobile={panelOpen}
      />

      <FlightBadge flight={flight} />
      <Legend />
      <StationCard station={selected} cityLabel={city?.label ?? ''} onClose={() => setSelectedId(null)} onShare={share} />
      <Toast message={dataError ?? toast} action={dataError ? 'Réessayer' : null} onAction={retry} />
      <Intro done={introDone} />
    </main>
  )
}
