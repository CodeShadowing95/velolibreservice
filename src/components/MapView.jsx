import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import Map, { Layer, Marker, Source } from 'react-map-gl'
import mapboxgl from 'mapbox-gl'
import { distanceKm, prefersReducedMotion } from '../lib/geo'
import { clusterCountLayer, clusterLayer, countLayer, dotLayer, SOURCE_ID, TRIP_SOURCE, tripBikeLayer, tripCasingLayer, tripWalkLayer } from '../lib/mapLayers'
import { amount, levelOf } from '../lib/availability'
import { tripGeoJSON } from '../lib/trip'
import { PULSE_SOURCE, pulseDotLayer, pulseFluxLayer } from '../lib/pulse'
import { MAPBOX_TOKEN } from '../lib/env'

const TOKEN = MAPBOX_TOKEN
const INTERACTIVE = ['clusters', 'station-dot']
const EMPTY = { type: 'FeatureCollection', features: [] }
const INITIAL_VIEW = { longitude: 6.5, latitude: 47.5, zoom: 3.4 }

export default function MapView({ mapRef, styleUrl, stations, waveCenter, selected, userPosition, onSelect, onLoad, mode, elecOnly, view, trip, origin, dest }) {
  const pulse = view === 'pouls'
  const [cursor, setCursor] = useState('')

  // GeoJSON de toutes les stations. `d` = distance au centre de la ville courante,
  // utilisée par l'animation de « vague » à l'arrivée.
  const data = useMemo(() => ({
    type: 'FeatureCollection',
    features: stations.map((s) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [s.lng, s.lat] },
      properties: {
        id: s.id,
        value: amount(s, mode, elecOnly),
        level: levelOf(amount(s, mode, elecOnly)),
        d: waveCenter ? Math.round(distanceKm(waveCenter, [s.lng, s.lat]) * 100) / 100 : 0,
      },
    })),
  }), [stations, waveCenter, mode, elecOnly])

  const tripData = useMemo(() => tripGeoJSON(trip), [trip])

  // Le trajet se dessine du départ vers l'arrivée (≈ 1,6 s), sauf si l'utilisateur limite les animations.
  useEffect(() => {
    if (!trip || prefersReducedMotion()) return
    const map = mapRef.current?.getMap()
    let raf
    const t0 = performance.now()
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1600)
      const src = map?.getSource(TRIP_SOURCE)
      if (src) src.setData(tripGeoJSON(trip, 1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [trip, mapRef])

  const byId = useMemo(() => new globalThis.Map(stations.map((s) => [s.id, s])), [stations])

  const handleClick = useCallback((e) => {
    const f = e.features?.[0]
    if (!f) return
    const map = mapRef.current?.getMap()
    if (f.layer.id === 'clusters') {
      map.getSource(SOURCE_ID).getClusterExpansionZoom(f.properties.cluster_id, (err, zoom) => {
        if (!err) map.easeTo({ center: f.geometry.coordinates, zoom: zoom + 0.3, duration: 700 })
      })
    } else {
      const s = byId.get(f.properties.id)
      if (s) onSelect(s)
    }
  }, [byId, mapRef, onSelect])

  if (!TOKEN) {
    return (
      <div className="absolute inset-0 grid place-items-center bg-brume p-8 text-center">
        <p className="max-w-md text-ardoise">
          Jeton Mapbox manquant. Ajoutez <code className="font-roboto">VITE_MAPBOX_TOKEN</code> dans le fichier <code className="font-roboto">.env</code> (voir <code className="font-roboto">.env.example</code>).
        </p>
      </div>
    )
  }

  return (
    <Map
      ref={mapRef}
      mapLib={mapboxgl}
      mapboxAccessToken={TOKEN}
      initialViewState={INITIAL_VIEW}
      mapStyle={styleUrl}
      style={{ position: 'absolute', inset: 0 }}
      interactiveLayerIds={pulse ? [] : INTERACTIVE}
      onClick={handleClick}
      onMouseEnter={() => setCursor('pointer')}
      onMouseLeave={() => setCursor('')}
      cursor={cursor}
      onLoad={onLoad}
      attributionControl
      reuseMaps
      dragRotate={false}
      locale={{ 'NavigationControl.ZoomIn': 'Zoomer', 'NavigationControl.ZoomOut': 'Dézoomer' }}
    >
      <Source id={TRIP_SOURCE} type="geojson" data={tripData}>
        <Layer {...tripWalkLayer} />
        <Layer {...tripCasingLayer} />
        <Layer {...tripBikeLayer} />
      </Source>

      <Source id={SOURCE_ID} type="geojson" data={data} cluster clusterMaxZoom={11} clusterRadius={48}>
        <Layer {...clusterLayer(!pulse)} />
        <Layer {...clusterCountLayer(!pulse)} />
        <Layer {...dotLayer(selected?.id, !pulse)} />
        <Layer {...countLayer(selected?.id, !pulse)} />
      </Source>

      {pulse && (
        <Source id={PULSE_SOURCE} type="geojson" data={EMPTY}>
          <Layer {...pulseFluxLayer} />
          <Layer {...pulseDotLayer} />
        </Source>
      )}

      {origin && view === 'trajet' && (
        <Marker longitude={origin.coord[0]} latitude={origin.coord[1]} anchor="center">
          <span className="block h-5 w-5 rounded-full border-4 border-encre bg-white shadow-doux" role="img" aria-label={`Départ : ${origin.label}`} />
        </Marker>
      )}
      {dest && view === 'trajet' && (
        <Marker longitude={dest.coord[0]} latitude={dest.coord[1]} anchor="bottom">
          <svg width="30" height="38" viewBox="0 0 30 38" role="img" aria-label={`Arrivée : ${dest.label}`} className="drop-shadow-[0_6px_10px_rgba(23,33,43,.3)]">
            <path d="M15 37s13-11.2 13-21A13 13 0 0 0 2 16c0 9.8 13 21 13 21Z" fill="#17212B" stroke="#fff" strokeWidth="2.5" />
            <circle cx="15" cy="15.5" r="4.5" fill="#fff" />
          </svg>
        </Marker>
      )}
      {trip && view === 'trajet' && [
        { s: trip.start, label: 'Prendre ici', cls: 'bg-sauge' },
        { s: trip.end, label: 'Déposer ici', cls: 'bg-encre' },
      ].filter((x) => x.s.id !== selected?.id).map(({ s, label, cls }) => (
        <Marker key={s.id} longitude={s.lng} latitude={s.lat} anchor="bottom" offset={[0, -10]} style={{ zIndex: 4 }}>
          <button type="button" onClick={() => onSelect(byId.get(s.id) ?? s)} className={`rounded-full border-2 border-white px-2.5 py-1 text-xs font-bold text-white shadow-doux ${cls}`}>
            {label}
          </button>
        </Marker>
      ))}

      {selected && !pulse && (
        <Marker longitude={selected.lng} latitude={selected.lat} anchor="center" style={{ zIndex: 5 }}>
          <button
            type="button"
            onClick={() => onSelect(selected)}
            aria-label={`${selected.name}, station sélectionnée`}
            className="relative isolate flex h-11 min-w-11 -translate-y-1.5 items-center justify-center rounded-full border-[3px] border-white bg-encre px-3 font-roboto text-[17px] font-bold text-white shadow-[0_12px_28px_rgba(23,33,43,.32)]"
          >
            <span key={selected.id} className="anim-halo absolute -inset-1.5 -z-10 rounded-full bg-sauge" aria-hidden="true" />
            {amount(selected, mode, elecOnly)}
          </button>
        </Marker>
      )}

      {userPosition && (
        <Marker longitude={userPosition[0]} latitude={userPosition[1]} anchor="center">
          <span className="relative flex h-5 w-5" role="img" aria-label="Votre position">
            <span className="anim-halo absolute inset-0 rounded-full bg-[#3B82F6]" />
            <span className="relative h-5 w-5 rounded-full border-[3px] border-white bg-[#3B82F6] shadow-doux" />
          </span>
        </Marker>
      )}
    </Map>
  )
}

MapView.propTypes = {
  mapRef: PropTypes.object.isRequired,
  styleUrl: PropTypes.string.isRequired,
  stations: PropTypes.array.isRequired,
  waveCenter: PropTypes.array,
  selected: PropTypes.object,
  userPosition: PropTypes.array,
  onSelect: PropTypes.func.isRequired,
  onLoad: PropTypes.func,
  mode: PropTypes.oneOf(['velo', 'place']).isRequired,
  elecOnly: PropTypes.bool.isRequired,
  view: PropTypes.string.isRequired,
  trip: PropTypes.object,
  origin: PropTypes.object,
  dest: PropTypes.object,
}

