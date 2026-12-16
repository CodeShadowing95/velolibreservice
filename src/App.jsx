import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import MapView from './components/MapView'
import Panel from './components/Panel'
import StationCard from './components/StationCard'
import MapControls from './components/MapControls'
import CityChips from './components/CityChips'
import Home from './components/Home'
import { MAPBOX_TOKEN } from './lib/env'
import { FlightBadge, Intro, Legend, Toast } from './components/Overlays'
import TripPlanner from './components/TripPlanner'
import PulsePanel from './components/PulsePanel'
import { amount, fallbackFor } from './lib/availability'
import { planTrip } from './lib/trip'
import { useBikeData } from './hooks/useBikeData'
import { initialTheme, useTheme } from './hooks/useTheme'
import { DEFAULT_CITY } from './lib/cities'
import { bounds, distanceKm, flightDuration, prefersReducedMotion } from './lib/geo'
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
  // Accueil par compagnie : affiché tant qu'aucune compagnie n'est donnée par l'URL.
  const [home, setHome] = useState(!initial.ville)
  const [selectedId, setSelectedId] = useState(null)
  const [mapReady, setMapReady] = useState(false)
  const [flight, setFlight] = useState(null)
  const [waveCenter, setWaveCenter] = useState(null)
  const [styleId, setStyleId] = useState(() => localStorage.getItem('bm-style') || (initialTheme() === 'dark' ? 'sombre' : 'clair'))
  const [theme, toggleTheme] = useTheme()
  const [panelOpen, setPanelOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [userPos, setUserPos] = useState(null)
  const [locating, setLocating] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const [view, setView] = useState('stations')
  const [mode, setMode] = useState(() => (localStorage.getItem('bm-mode') === 'place' ? 'place' : 'velo'))
  const [elecOnly, setElecOnly] = useState(() => localStorage.getItem('bm-elec') === '1')
  const [origin, setOrigin] = useState(null)
  const [dest, setDest] = useState(null)
  const [trip, setTrip] = useState({ status: 'idle', result: null, error: null })
  const [tripNonce, setTripNonce] = useState(0)
  const started = useRef(false)
  const stopWave = useRef(() => {})

  const city = cities.find((c) => c.name === cityName) ?? null
  const cityStations = useMemo(() => byContract.get(cityName) ?? [], [byContract, cityName])
  // La station sélectionnée est relue à chaque rafraîchissement des données.
  const selected = selectedId ? stations.find((s) => s.id === selectedId) ?? null : null
  // Plan B : si la station choisie n'a plus (ou presque plus) ce qu'on cherche.
  const fallback = useMemo(() => {
    return fallbackFor(selected, cityStations.length ? cityStations : stations, { mode, elecOnly })
  }, [selected, cityStations, stations, mode, elecOnly])
  const styleUrl = (MAP_STYLES.find((s) => s.id === styleId) ?? MAP_STYLES[0]).url

  const getMap = useCallback(() => mapRef.current?.getMap(), [])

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
  }, [getMap])

  const focusStation = useCallback((s) => {
    const map = getMap()
    if (!map) return
    const km = distanceKm(map.getCenter().toArray(), [s.lng, s.lat])
    const camera = { center: [s.lng, s.lat], zoom: Math.max(map.getZoom(), 15), padding: cameraPadding(true), essential: false }
    if (km > 8) map.flyTo({ ...camera, duration: flightDuration(km), curve: 1.42 })
    else map.easeTo({ ...camera, duration: 900 })
  }, [getMap])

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

  const clearTrip = useCallback(() => {
    setOrigin(null)
    setDest(null)
    setTrip({ status: 'idle', result: null, error: null })
  }, [])

  const chooseCity = useCallback((c) => {
    if (!c || c.empty) return
    if (c.name !== cityName) clearTrip()
    setCityName(c.name)
    setSelectedId(null)
    setPanelOpen(false)
    flyToCity(c)
  }, [flyToCity, cityName, clearTrip])

  // Premier vol, depuis la vue d'Europe, dès que la carte et les données sont prêtes.
  useEffect(() => {
    if (home || started.current || !mapReady || status === 'loading') return
    started.current = true
    const c = cities.find((x) => x.name === cityName) ?? cities.find((x) => !x.empty)
    if (!c) return
    if (c.name !== cityName) setCityName(c.name)
    const target = initial.station && (byContract.get(c.name) ?? []).find((s) => String(s.number) === initial.station)
    window.setTimeout(() => flyToCity(c, target ? () => selectStation(target) : undefined), 350)
  }, [home, mapReady, status, cities, cityName, byContract, initial, flyToCity, selectStation])

  // Depuis l'accueil : le premier choix déclenche le vol d'ouverture, les suivants un vol normal.
  const enterCompany = useCallback((c) => {
    if (!c || c.empty) return
    setHome(false)
    if (started.current) chooseCity(c)
    else setCityName(c.name)
  }, [chooseCity])

  // Calcul du trajet dès que le départ et l'arrivée sont connus.
  useEffect(() => {
    if (!origin || !dest) { setTrip({ status: 'idle', result: null, error: null }); return }
    const ctrl = new AbortController()
    setTrip((t) => ({ ...t, status: 'loading', error: null }))
    planTrip({ origin, dest, stations: byContract.get(cityName) ?? [], elecOnly, signal: ctrl.signal })
      .then((result) => {
        setTrip({ status: 'ready', result, error: null })
        const map = getMap()
        if (!map) return
        if (!isDesktop()) setPanelOpen(false)
        const pts = result.legs.flatMap((l) => l.coordinates)
        map.fitBounds(bounds(pts), { padding: cameraPadding(false), maxZoom: 16, duration: prefersReducedMotion() ? 0 : 1400, essential: false })
      })
      .catch((err) => { if (!ctrl.signal.aborted) setTrip({ status: 'error', result: null, error: err.message }) })
    return () => ctrl.abort()
    // Les données rafraîchies chaque minute ne relancent pas le calcul : la fiche du trajet
    // affiche l'état en direct des stations et propose de recalculer si besoin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin, dest, elecOnly, cityName, tripNonce, getMap])

  const changeView = (v) => {
    setView(v)
    if (v === 'pouls') setSelectedId(null)
    if (v === 'trajet' && !isDesktop()) setPanelOpen(true)
  }

  const requestPosition = () => new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error("La géolocalisation n'est pas disponible sur cet appareil.")); return }
    navigator.geolocation.getCurrentPosition(
      (pos) => { const p = [pos.coords.longitude, pos.coords.latitude]; setUserPos(p); resolve(p) },
      (err) => reject(new Error(err.code === 1 ? 'Autorisez la localisation pour partir de votre position.' : 'Position introuvable pour le moment.')),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  })

  const chooseOrigin = (place) => {
    if (!place?.mine) { setOrigin(place); return }
    requestPosition()
      .then((coord) => setOrigin({ id: 'ma-position', label: 'Ma position', coord }))
      .catch((err) => notify(err.message))
  }

  // URL partageable : ?ville=lyon&station=3011
  useEffect(() => {
    if (!started.current || home) return
    const p = new URLSearchParams()
    p.set('ville', cityName)
    if (selected) p.set('station', String(selected.number))
    window.history.replaceState(null, '', `${window.location.pathname}?${p}`)
  }, [cityName, selected, home])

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

  // `silent` : recherche lancée d'office à l'ouverture, sans message en cas d'échec.
  const locate = ({ silent = false } = {}) => {
    if (!navigator.geolocation) return silent ? undefined : notify("La géolocalisation n'est pas disponible sur cet appareil.")
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const p = [pos.coords.longitude, pos.coords.latitude]
        setUserPos(p)
        let best = null
        let bestKm = Infinity
        for (const s of stations) {
          if (amount(s, mode, elecOnly) === 0) continue
          const d = distanceKm(p, [s.lng, s.lat])
          if (d < bestKm) { best = s; bestKm = d }
        }
        if (best && bestKm < 50) {
          // Depuis l'accueil, on arrive directement sur la station : pas de vol d'ouverture.
          started.current = true
          setHome(false)
          selectStation(best)
          if (silent) notify(`Station la plus proche de vous : ${best.name}.`)
        } else if (!silent) {
          getMap()?.flyTo({ center: p, zoom: 13, duration: 2000, essential: false })
          notify(`Aucune station JCDecaux avec ${mode === 'place' ? 'une place libre' : 'un vélo'} à moins de 50 km.`)
        }
      },
      (err) => {
        setLocating(false)
        if (!silent) notify(err.code === 1 ? 'Autorisez la localisation pour trouver la station la plus proche.' : 'Position introuvable pour le moment.')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }

  // « Autour de moi » dès l'ouverture, seulement si la localisation a déjà été autorisée :
  // on ne déclenche jamais la demande d'autorisation sans geste de la personne.
  const locateRef = useRef(locate)
  locateRef.current = locate
  const autoLocated = useRef(false)
  useEffect(() => {
    if (autoLocated.current || !home || initial.ville || status !== 'ready') return
    autoLocated.current = true
    navigator.permissions?.query({ name: 'geolocation' })
      .then((p) => { if (p.state === 'granted') locateRef.current({ silent: true }) })
      .catch(() => {})
  }, [home, initial, status])

  const share = async (s) => {
    const url = `${window.location.origin}${window.location.pathname}?ville=${s.contract}&station=${s.number}`
    if (navigator.share) {
      try { await navigator.share({ title: `${s.name} · Bikemapper`, text: `${s.bikes} vélos disponibles`, url }); return 'shared' } catch { return null }
    }
    try { await navigator.clipboard.writeText(url); return 'copied' } catch { notify('Impossible de copier le lien.'); return null }
  }

  const changeMode = (m) => { setMode(m); localStorage.setItem('bm-mode', m) }
  const changeElec = (v) => { setElecOnly(v); localStorage.setItem('bm-elec', v ? '1' : '0') }

  const changeStyle = (id) => {
    setStyleId(id)
    localStorage.setItem('bm-style', id)
  }

  // Le fond de carte suit le thème, sauf si un autre style (rues, satellite, 3D) a été choisi.
  const changeTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    if (next === 'dark' && styleId === 'clair') changeStyle('sombre')
    if (next === 'light' && styleId === 'sombre') changeStyle('clair')
    toggleTheme()
  }

  const introDone = ((mapReady || !HAS_TOKEN) && status !== 'loading') || timedOut
  const dataError = status === 'error' ? 'Impossible de charger les stations JCDecaux.' : null

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-brume">
      <div inert={home ? '' : undefined} aria-hidden={home || undefined} className="contents">
      <MapView
        mapRef={mapRef}
        styleUrl={styleUrl}
        stations={stations}
        waveCenter={waveCenter}
        selected={selected}
        userPosition={userPos}
        onSelect={selectStation}
        onLoad={() => setMapReady(true)}
        mode={mode}
        elecOnly={elecOnly}
        view={view}
        trip={view === 'trajet' ? trip.result : null}
        origin={origin}
        dest={dest}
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
        onHome={() => setHome(true)}
        onSelect={selectStation}
        expanded={panelOpen}
        onToggle={() => setPanelOpen((v) => !v)}
        view={view}
        onView={changeView}
        mode={mode}
        elecOnly={elecOnly}
        onMode={changeMode}
        onElec={changeElec}
        tripView={
          <TripPlanner
            city={city}
            stations={cityStations}
            elecOnly={elecOnly}
            origin={origin}
            dest={dest}
            trip={trip}
            onOrigin={chooseOrigin}
            onDest={setDest}
            onSwap={() => { setOrigin(dest); setDest(origin) }}
            onClear={clearTrip}
            onRetry={() => setTripNonce((n) => n + 1)}
            onSelect={selectStation}
          />
        }
        pulseView={view === 'pouls' ? <PulsePanel city={city} stations={cityStations} getMap={getMap} /> : null}
      />

      <MapControls
        onZoomIn={() => getMap()?.zoomIn({ duration: 400 })}
        onZoomOut={() => getMap()?.zoomOut({ duration: 400 })}
        onLocate={() => locate()}
        locating={locating}
        onRecenter={() => { setSelectedId(null); flyToCity(city) }}
        styleId={styleId}
        onStyle={changeStyle}
        theme={theme}
        onTheme={changeTheme}
        hiddenOnMobile={panelOpen}
      />

      <CityChips city={city} cities={cities} onCity={chooseCity} onHome={() => setHome(true)} hiddenOnMobile={panelOpen} />
      <FlightBadge flight={flight} />
      <Legend mode={mode} elecOnly={elecOnly} hidden={view === 'pouls'} />
      <StationCard
        station={view === 'pouls' ? null : selected}
        cityLabel={city ? `${city.company} · ${city.label}` : ''}
        onClose={() => setSelectedId(null)}
        onShare={share}
        mode={mode}
        elecOnly={elecOnly}
        fallback={fallback}
        onSelect={selectStation}
      />
      </div>
      <Home
        open={home}
        companies={cities}
        loading={status === 'loading'}
        current={started.current ? cityName : undefined}
        onChoose={enterCompany}
        onLocate={() => locate()}
        locating={locating}
        theme={theme}
        onTheme={changeTheme}
        onClose={started.current ? () => setHome(false) : undefined}
      />
      <Toast message={dataError ?? toast} action={dataError ? 'Réessayer' : null} onAction={retry} />
      <Intro done={introDone} />
    </main>
  )
}
