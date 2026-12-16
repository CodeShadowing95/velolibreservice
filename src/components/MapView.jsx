import { useCallback, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import Map, { Layer, Marker, Source } from 'react-map-gl'
import mapboxgl from 'mapbox-gl'
import { distanceKm } from '../lib/geo'
import { clusterCountLayer, clusterLayer, countLayer, dotLayer, SOURCE_ID } from '../lib/mapLayers'
import { MAPBOX_TOKEN } from '../lib/env'

const TOKEN = MAPBOX_TOKEN
const INTERACTIVE = ['clusters', 'station-dot']
const INITIAL_VIEW = { longitude: 6.5, latitude: 47.5, zoom: 3.4 }

export default function MapView({ mapRef, styleUrl, stations, waveCenter, selected, userPosition, onSelect, onLoad }) {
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
        bikes: s.bikes,
        level: s.level,
        d: waveCenter ? Math.round(distanceKm(waveCenter, [s.lng, s.lat]) * 100) / 100 : 0,
      },
    })),
  }), [stations, waveCenter])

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
      interactiveLayerIds={INTERACTIVE}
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
      <Source id={SOURCE_ID} type="geojson" data={data} cluster clusterMaxZoom={11} clusterRadius={48}>
        <Layer {...clusterLayer} />
        <Layer {...clusterCountLayer} />
        <Layer {...dotLayer(selected?.id)} />
        <Layer {...countLayer(selected?.id)} />
      </Source>

      {selected && (
        <Marker longitude={selected.lng} latitude={selected.lat} anchor="center" style={{ zIndex: 5 }}>
          <button
            type="button"
            onClick={() => onSelect(selected)}
            aria-label={`${selected.name}, station sélectionnée`}
            className="relative isolate flex h-11 min-w-11 -translate-y-1.5 items-center justify-center rounded-full border-[3px] border-white bg-encre px-3 font-roboto text-[17px] font-bold text-white shadow-[0_12px_28px_rgba(23,33,43,.32)]"
          >
            <span key={selected.id} className="anim-halo absolute -inset-1.5 -z-10 rounded-full bg-sauge" aria-hidden="true" />
            {selected.bikes}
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
}

