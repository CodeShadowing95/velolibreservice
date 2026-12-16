import { useEffect, useId, useState } from 'react'
import PropTypes from 'prop-types'
import { AlertIcon, BikeIcon, CloseIcon, LocateIcon, ParkingIcon, PinIcon, SwapIcon, WalkIcon } from './Icons'
import { geocode } from '../lib/mapboxApi'
import { amount, unit } from '../lib/availability'
import { formatKm } from '../lib/geo'
import { formatMin } from '../lib/trip'

const normalize = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const MY_POSITION = { id: 'ma-position', label: 'Ma position', sub: 'Utiliser la localisation', mine: true }

const expand = (box, pad = 0.06) => box && [[box[0][0] - pad, box[0][1] - pad], [box[1][0] + pad, box[1][1] + pad]]

function PlaceField({ label, icon, value, onChange, city, stations, allowMyPosition, placeholder }) {
  const id = useId()
  const [text, setText] = useState(value?.label ?? '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [remote, setRemote] = useState([])

  useEffect(() => { setText(value?.label ?? '') }, [value])

  const q = text.trim()
  const typing = open && q.length >= 3 && q !== value?.label

  useEffect(() => {
    if (!typing) { setRemote([]); return }
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      geocode(q, { proximity: city?.center, bbox: expand(city?.box), signal: ctrl.signal })
        .then(setRemote)
        .catch(() => {})
    }, 250)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [q, typing, city])

  const local = typing
    ? stations.filter((s) => normalize(s.name).includes(normalize(q))).slice(0, 3)
      .map((s) => ({ id: s.id, label: s.name, sub: 'Station', coord: [s.lng, s.lat] }))
    : []
  const results = [...(allowMyPosition && open && !typing ? [MY_POSITION] : []), ...local, ...(typing ? remote : [])]
  const show = open && results.length > 0

  const choose = (r) => {
    if (!r) return
    onChange(r)
    setOpen(false)
  }

  const onKeyDown = (e) => {
    if (!results.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => (i + 1) % results.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i - 1 + results.length) % results.length) }
    else if (e.key === 'Enter') { e.preventDefault(); choose(results[active]) }
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="relative">
      <label htmlFor={`${id}-in`} className="sr-only">{label}</label>
      <div className="flex h-12 items-center gap-2.5 rounded-2xl border border-ligne bg-brume px-3.5 focus-within:border-sauge">
        <span className="shrink-0 text-ardoise">{icon}</span>
        <input
          id={`${id}-in`}
          type="text"
          role="combobox"
          aria-expanded={show}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={show ? `${id}-o-${active}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={text}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0) }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-ardoise md:text-[15px]"
        />
        {value && (
          <button type="button" aria-label={`Effacer : ${label}`} onClick={() => { onChange(null); setText('') }} className="grid h-7 w-7 place-items-center rounded-full text-ardoise hover:bg-ligne">
            <CloseIcon width={14} height={14} />
          </button>
        )}
      </div>
      {show && (
        <ul id={`${id}-list`} role="listbox" className="defilement absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-72 overflow-auto rounded-2xl border border-ligne bg-surface p-1.5 shadow-fiche">
          {results.map((r, i) => (
            <li
              key={r.id}
              id={`${id}-o-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); choose(r) }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 ${i === active ? 'bg-menthe' : ''}`}
            >
              {r.mine ? <LocateIcon width={16} height={16} className="shrink-0 text-[#3B82F6]" /> : <PinIcon width={16} height={16} className="shrink-0 text-ardoise" />}
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-bold">{r.label}</span>
                {r.sub && <span className="truncate text-xs text-ardoise">{r.sub}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

PlaceField.propTypes = {
  label: PropTypes.string.isRequired,
  icon: PropTypes.node,
  value: PropTypes.object,
  onChange: PropTypes.func.isRequired,
  city: PropTypes.object,
  stations: PropTypes.array.isRequired,
  allowMyPosition: PropTypes.bool,
  placeholder: PropTypes.string,
}

function Leg({ icon, children }) {
  return (
    <li className="relative flex items-center gap-3 py-1.5 pl-1 text-sm text-ardoise">
      <span className="z-10 grid h-7 w-7 place-items-center rounded-full bg-brume text-ardoise">{icon}</span>
      <span>{children}</span>
    </li>
  )
}
Leg.propTypes = { icon: PropTypes.node, children: PropTypes.node }

function Stop({ station, live, n, what, label, onSelect, tone }) {
  const empty = n === 0
  return (
    <li className="relative">
      <button type="button" onClick={() => onSelect(live ?? station)} className="flex w-full items-center gap-3 rounded-xl py-1.5 pl-1 text-left hover:bg-brume">
        <span className={`z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full ${tone}`}>{what === 'place' ? <ParkingIcon width={15} height={15} /> : <BikeIcon width={15} height={15} />}</span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-bold text-encre">{station.name}</span>
          <span className={`font-roboto text-xs ${empty ? 'font-bold text-abricot-texte' : 'text-ardoise'}`}>{n} {label} en ce moment</span>
        </span>
      </button>
    </li>
  )
}
Stop.propTypes = { label: PropTypes.string.isRequired, station: PropTypes.object.isRequired, live: PropTypes.object, n: PropTypes.number.isRequired, what: PropTypes.string, onSelect: PropTypes.func.isRequired, tone: PropTypes.string }

export default function TripPlanner({ city, stations, elecOnly, origin, dest, trip, onOrigin, onDest, onSwap, onClear, onRetry, onSelect }) {
  const r = trip.result
  const liveStart = r && stations.find((s) => s.id === r.start.id)
  const liveEnd = r && stations.find((s) => s.id === r.end.id)
  const nStart = r ? amount(liveStart ?? r.start, 'velo', elecOnly) : 0
  const nEnd = r ? amount(liveEnd ?? r.end, 'place') : 0

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {r && trip.status === 'ready' && (
        <div className="rounded-2xl border border-ligne bg-surface p-4" aria-live="polite">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[26px] font-black leading-none tracking-[-0.01em]">≈ {formatMin(r.duration)}</p>
            <span className="font-roboto text-sm text-ardoise">{formatKm(r.distance / 1000)}</span>
          </div>
          {r.directWalk < r.duration && (
            <p className="mt-2 text-xs text-ardoise">À pied directement, comptez {formatMin(r.directWalk)} : le vélo ne fait pas gagner de temps ici.</p>
          )}
          <ol className="relative mt-3 flex flex-col before:absolute before:bottom-4 before:left-[18px] before:top-4 before:w-0.5 before:bg-ligne">
            <Leg icon={<WalkIcon width={15} height={15} />}>{formatMin(r.legs[0].duration)} à pied</Leg>
            <Stop station={r.start} live={liveStart} n={nStart} what="velo" label={unit('velo', elecOnly, nStart)} onSelect={onSelect} tone="bg-sauge text-white" />
            <Leg icon={<BikeIcon width={15} height={15} />}>{formatMin(r.legs[1].duration)} à vélo · {formatKm(r.legs[1].distance / 1000)}</Leg>
            <Stop station={r.end} live={liveEnd} n={nEnd} what="place" label={nEnd > 1 ? 'places libres' : 'place libre'} onSelect={onSelect} tone="bg-encre text-brume" />
            <Leg icon={<WalkIcon width={15} height={15} />}>{formatMin(r.legs[2].duration)} à pied</Leg>
          </ol>
          {(nStart === 0 || nEnd === 0) && (
            <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-abricot/15 px-3 py-2.5 text-sm">
              <AlertIcon width={16} height={16} className="shrink-0 text-abricot-texte" />
              <span className="flex-1">{nStart === 0 ? 'Plus de vélo à la station de départ.' : "Plus de place à la station d'arrivée."}</span>
              <button type="button" onClick={onRetry} className="font-bold text-sauge-fonce hover:underline">Recalculer</button>
            </div>
          )}
          {r.legs.some((l) => l.approx) && <p className="mt-2 font-roboto text-[11px] text-ardoise">Durées estimées à vol d&apos;oiseau : itinéraire détaillé indisponible.</p>}
        </div>
      )}

      <div className="relative flex flex-col gap-2">
        <PlaceField label="Départ" icon={<span className="block h-3 w-3 rounded-full border-[3px] border-encre bg-surface" />} value={origin} onChange={onOrigin} city={city} stations={stations} allowMyPosition placeholder="D'où partez-vous ?" />
        <PlaceField label="Arrivée" icon={<PinIcon width={18} height={18} className="text-encre" />} value={dest} onChange={onDest} city={city} stations={stations} placeholder={city ? `Où allez-vous à ${city.label} ?` : 'Où allez-vous ?'} />
        <button
          type="button"
          onClick={onSwap}
          aria-label="Inverser départ et arrivée"
          disabled={!origin && !dest}
          className="absolute right-12 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full border border-ligne bg-surface text-ardoise shadow-doux hover:text-encre disabled:opacity-0"
        >
          <SwapIcon width={15} height={15} />
        </button>
      </div>

      {trip.status === 'loading' && (
        <p role="status" className="anim-respire rounded-2xl bg-surface/70 px-4 py-3 text-sm text-ardoise">Recherche des meilleures stations…</p>
      )}
      {trip.status === 'error' && (
        <p role="alert" className="flex items-start gap-2.5 rounded-2xl bg-abricot/15 px-4 py-3 text-sm">
          <AlertIcon width={16} height={16} className="mt-0.5 shrink-0 text-abricot-texte" /> {trip.error}
        </p>
      )}
      {trip.status === 'idle' && (
        <p className="rounded-2xl bg-brume p-4 text-sm leading-relaxed text-ardoise">
          Indiquez un départ et une arrivée : Bikemapper choisit une station avec {elecOnly ? 'un vélo électrique' : 'un vélo'} près de vous et une station avec une place libre près de votre destination.
        </p>
      )}

      {(origin || dest) && (
        <button type="button" onClick={onClear} className="self-start rounded-full px-1 text-sm font-bold text-ardoise hover:text-encre">Effacer le trajet</button>
      )}
    </div>
  )
}

TripPlanner.propTypes = {
  city: PropTypes.object,
  stations: PropTypes.array.isRequired,
  elecOnly: PropTypes.bool.isRequired,
  origin: PropTypes.object,
  dest: PropTypes.object,
  trip: PropTypes.object.isRequired,
  onOrigin: PropTypes.func.isRequired,
  onDest: PropTypes.func.isRequired,
  onSwap: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
  onRetry: PropTypes.func.isRequired,
  onSelect: PropTypes.func.isRequired,
}
