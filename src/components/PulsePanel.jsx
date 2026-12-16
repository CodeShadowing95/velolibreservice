import { useEffect, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { PauseIcon, PlayIcon } from './Icons'
import { fetchPulse, MIN_FRAMES, PULSE_SOURCE, pulseFeatures, totals } from '../lib/pulse'
import { prefersReducedMotion } from '../lib/geo'

const HOUR_PER_SECOND = 3600 // à 1×, une heure de relevés défile en une seconde
const fmtTime = (t) => new Date(t * 1000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
const dayLabel = (t) => {
  const d = new Date(t * 1000).toDateString()
  if (d === new Date().toDateString()) return "aujourd'hui"
  if (d === new Date(Date.now() - 86400000).toDateString()) return 'hier'
  return new Date(t * 1000).toLocaleDateString('fr-FR', { weekday: 'long' })
}

function Sparkline({ series, t }) {
  if (series.length < 2) return null
  const t0 = series[0].t
  const t1 = series[series.length - 1].t
  const max = Math.max(...series.map((p) => p.v))
  const min = Math.min(...series.map((p) => p.v))
  const x = (tt) => ((tt - t0) / (t1 - t0 || 1)) * 300
  const y = (v) => 52 - ((v - min) / (max - min || 1)) * 44
  const line = series.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join('')
  return (
    <svg viewBox="0 0 300 56" preserveAspectRatio="none" className="h-14 w-full" aria-hidden="true">
      <path d={`${line}L300,56L0,56Z`} className="fill-menthe" />
      <path d={line} fill="none" className="stroke-sauge" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <line x1={x(t)} x2={x(t)} y1="0" y2="56" className="stroke-encre" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
Sparkline.propTypes = { series: PropTypes.array.isRequired, t: PropTypes.number }

export default function PulsePanel({ city, stations, getMap }) {
  const [state, setState] = useState({ status: 'loading', data: null })
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [, force] = useState(0)
  const tRef = useRef(0)

  useEffect(() => {
    if (!city) return
    const ctrl = new AbortController()
    setState({ status: 'loading', data: null })
    fetchPulse(city.name, ctrl.signal)
      .then((data) => {
        setState({ status: 'ready', data })
        if (data.frames.length >= MIN_FRAMES) {
          tRef.current = data.frames[0].t
          setT(data.frames[0].t)
          setPlaying(!prefersReducedMotion())
        }
      })
      .catch(() => { if (!ctrl.signal.aborted) setState({ status: 'ready', data: { numbers: [], frames: [], unavailable: true } }) })
    return () => ctrl.abort()
  }, [city])

  const data = state.data
  const ready = data && data.frames.length >= MIN_FRAMES
  const start = ready ? data.frames[0].t : 0
  const end = ready ? data.frames[data.frames.length - 1].t : 0
  const coords = useMemo(() => new Map(stations.map((s) => [s.number, [s.lng, s.lat]])), [stations])
  const names = useMemo(() => new Map(stations.map((s) => [s.number, s.name])), [stations])
  const series = useMemo(() => (ready ? totals(data.frames) : []), [ready, data])
  const fc = useMemo(() => (ready ? pulseFeatures(data, coords, t) : null), [ready, data, coords, t])

  // Lecture : le temps des relevés avance de `speed` heures par seconde.
  useEffect(() => {
    if (!playing || !ready) return
    let raf
    let last = performance.now()
    const step = (now) => {
      const next = Math.min(end, tRef.current + ((now - last) / 1000) * HOUR_PER_SECOND * speed)
      last = now
      tRef.current = next
      setT(next)
      if (next >= end) { setPlaying(false); return }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, ready, end, speed])

  // Pousse les points vers la source Mapbox (sans repasser par React à chaque image).
  useEffect(() => {
    if (!fc) return
    const map = getMap()
    const src = map?.getSource(PULSE_SOURCE)
    if (src) src.setData(fc)
    else { const id = setTimeout(() => force((x) => x + 1), 120); return () => clearTimeout(id) }
  }, [fc, getMap])

  // Vue inclinée pendant le replay, pour donner du relief au mouvement.
  useEffect(() => {
    const map = getMap()
    if (!map || prefersReducedMotion()) return
    map.easeTo({ pitch: 42, duration: 1200, essential: false })
    return () => { map.easeTo({ pitch: 0, duration: 900, essential: false }) }
  }, [getMap])

  const play = () => {
    if (tRef.current >= end) { tRef.current = start; setT(start) }
    setPlaying((p) => !p)
  }

  if (state.status === 'loading') {
    return <div className="anim-respire h-40 rounded-2xl bg-surface/70" role="status" aria-label="Chargement du pouls" />
  }

  if (!ready) {
    const first = data?.frames[0]?.t
    return (
      <div className="flex flex-col gap-2 rounded-2xl bg-brume p-4 text-sm leading-relaxed text-ardoise">
        <p className="font-bold text-encre">Le pouls de {city?.label ?? 'la ville'} se prépare</p>
        {data?.unavailable
          ? <p>Le replay n&apos;est disponible que sur le site en ligne, où les relevés sont collectés.</p>
          : <p>
              {first ? `La collecte a commencé à ${fmtTime(first)}. ` : "La collecte démarre dès la mise en ligne : un relevé toutes les 10 minutes. "}
              Il faut au moins une heure de relevés pour rejouer la journée. Repassez un peu plus tard, et demain vous verrez une journée complète.
            </p>}
      </div>
    )
  }

  const peak = Math.max(...series.map((p) => p.v))
  const parked = fc.features.reduce((s, f) => s + f.properties.b, 0)
  const moving = Math.max(0, Math.round(peak - parked))
  const busiest = fc.features.reduce((a, f) => (Math.abs(f.properties.delta) > Math.abs(a?.properties.delta ?? 0) ? f : a), null)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={play} aria-label={playing ? 'Pause' : 'Lecture'} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-sauge text-white hover:bg-sauge/85">
          {playing ? <PauseIcon width={18} height={18} /> : <PlayIcon width={18} height={18} />}
        </button>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-roboto text-[28px] font-bold leading-none tabular-nums" aria-live="off">{fmtTime(t)}</span>
          <span className="text-xs text-ardoise">{dayLabel(t)} · {city?.label}</span>
        </div>
        <button type="button" onClick={() => setSpeed((s) => (s === 1 ? 4 : 1))} aria-label={`Vitesse ${speed === 1 ? 'normale' : 'rapide'}`} className="h-9 rounded-full border border-ligne bg-surface px-3 font-roboto text-sm font-bold hover:border-sauge">
          {speed}×
        </button>
      </div>

      <label className="flex flex-col gap-1">
        <span className="sr-only">Moment du replay</span>
        <input
          type="range"
          min={start}
          max={end}
          step={60}
          value={t}
          onChange={(e) => { setPlaying(false); tRef.current = Number(e.target.value); setT(Number(e.target.value)) }}
          aria-valuetext={`${fmtTime(t)}, ${dayLabel(t)}`}
          className="w-full accent-sauge"
        />
        <span className="flex justify-between font-roboto text-[11px] text-ardoise"><span>{fmtTime(start)}</span><span>{fmtTime(end)}</span></span>
      </label>

      <div className="rounded-2xl border border-ligne bg-surface p-3">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-bold">≈ {moving.toLocaleString('fr-FR')} vélos en circulation</span>
          <span className="font-roboto text-xs text-ardoise">{Math.round(parked).toLocaleString('fr-FR')} garés</span>
        </div>
        <Sparkline series={series} t={t} />
        <p className="font-roboto text-[11px] leading-snug text-ardoise">Vélos garés dans les stations sur 24 h. La circulation est estimée par l&apos;écart avec le pic.</p>
      </div>

      {busiest && Math.abs(busiest.properties.delta) >= 2 && (
        <p className="text-sm text-ardoise">
          Ça bouge à <b className="text-encre">{names.get(busiest.properties.n) ?? 'une station'}</b> : {busiest.properties.delta > 0 ? '+' : '−'}{Math.round(Math.abs(busiest.properties.delta))} vélos en 30 min.
        </p>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1.5 font-roboto text-xs text-ardoise">
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-abricot/70 blur-[1px]" />départs</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-sauge/70 blur-[1px]" />arrivées</span>
        <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-sauge" />taille = vélos garés</span>
      </div>
    </div>
  )
}

PulsePanel.propTypes = {
  city: PropTypes.object,
  stations: PropTypes.array.isRequired,
  getMap: PropTypes.func.isRequired,
}
