import { useDeferredValue, useId, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { ChevronIcon, Logo, PulseIcon, RouteIcon, SearchIcon, PinIcon } from './Icons'
import ModeToggle from './ModeToggle'
import { distanceKm, formatKm } from '../lib/geo'
import { amount, levelOf } from '../lib/availability'

const TABS = [
  { id: 'stations', label: 'Stations', Icon: PinIcon },
  { id: 'trajet', label: 'Trajet', Icon: RouteIcon },
  { id: 'pouls', label: 'Pouls', Icon: PulseIcon },
]

const normalize = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const DOT = { dispo: 'bg-sauge', peu: 'bg-abricot', vide: 'border-2 border-dashed border-galet bg-white' }
const PAGE = 30

export default function Panel({ city, cities, stations, selected, status, updatedAt, onCity, onSelect, expanded, onToggle, view, onView, mode, elecOnly, onMode, onElec, tripView, pulseView }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [showAllCities, setShowAllCities] = useState(false)
  const [limit, setLimit] = useState(PAGE)
  const deferred = useDeferredValue(query)
  const listId = useId()

  const sorted = useMemo(() => {
    if (!city?.center) return stations
    return stations
      .map((s) => ({ s, d: distanceKm(city.center, [s.lng, s.lat]) }))
      .sort((a, b) => a.d - b.d)
      .map(({ s, d }) => ({ ...s, dist: d }))
  }, [stations, city])

  // Suggestions : stations de la ville courante, puis villes, insensible aux accents.
  const results = useMemo(() => {
    const q = normalize(deferred.trim())
    if (q.length < 2) return []
    const st = sorted
      .filter((s) => normalize(`${s.name} ${s.address}`).includes(q))
      .slice(0, 7)
      .map((s) => ({ type: 'station', key: s.id, label: s.name, sub: s.address || 'Adresse non renseignée', item: s }))
    const ct = cities
      .filter((c) => normalize(c.label).includes(q) && c.name !== city?.name)
      .slice(0, 3)
      .map((c) => ({ type: 'city', key: c.name, label: c.label, sub: c.empty ? 'Pas de données en ce moment' : `${c.count} stations`, item: c, disabled: c.empty }))
    return [...st, ...ct]
  }, [deferred, sorted, cities, city])

  const choose = (r) => {
    if (!r || r.disabled) return
    if (r.type === 'station') onSelect(r.item)
    else onCity(r.item)
    setQuery('')
    setOpen(false)
  }

  const onKeyDown = (e) => {
    if (!results.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => (i + 1) % results.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (i - 1 + results.length) % results.length) }
    else if (e.key === 'Enter') { e.preventDefault(); choose(results[active]) }
    else if (e.key === 'Escape') { setOpen(false) }
  }

  const activeCities = cities.filter((c) => !c.empty)
  const visibleCities = showAllCities ? cities : activeCities.slice(0, 5)
  const showList = open && results.length > 0
  const time = updatedAt?.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  return (
    <aside
      aria-label="Villes et stations"
      className={`verre pointer-events-auto absolute inset-x-0 bottom-0 z-20 flex max-h-[85dvh] flex-col gap-4 rounded-t-[28px] border border-white/90 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2 shadow-panneau transition-[transform] duration-500 ease-doux
        md:inset-y-6 md:left-6 md:right-auto md:max-h-none md:w-[372px] md:translate-y-0 md:rounded-3xl md:p-6
        ${expanded ? 'translate-y-0' : 'translate-y-[calc(100%-212px)]'}`}
    >
      <button type="button" onClick={onToggle} aria-expanded={expanded} aria-label={expanded ? 'Réduire le panneau' : 'Agrandir le panneau'} className="mx-auto flex h-6 w-16 items-center justify-center md:hidden">
        <span className="h-[5px] w-10 rounded-full bg-[#D7D2C8]" />
      </button>

      <header className="flex items-center gap-3 max-md:sr-only">
        <Logo />
        <div className="flex flex-col">
          <h1 className="text-[19px] font-black leading-tight tracking-[-0.01em]">Bikemapper</h1>
          <p className="font-roboto text-xs text-ardoise">Vélos en libre-service, en direct</p>
        </div>
      </header>

      <div role="tablist" aria-label="Vues" className="flex gap-1 rounded-2xl bg-brume p-1">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`${listId}-tab-${id}`}
            aria-selected={view === id}
            aria-controls={`${listId}-vue`}
            onClick={() => onView(id)}
            className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition-colors duration-300 ${view === id ? 'bg-white text-encre shadow-doux' : 'text-ardoise hover:text-encre'}`}
          >
            <Icon width={16} height={16} /> {label}
          </button>
        ))}
      </div>

      <div id={`${listId}-vue`} role="tabpanel" aria-labelledby={`${listId}-tab-${view}`} className="flex min-h-0 flex-1 flex-col gap-4">
      {view === 'trajet' && tripView}
      {view === 'pouls' && pulseView}
      {view === 'stations' && (<>
      <div className="relative">
        <label htmlFor={`${listId}-input`} className="sr-only">Rechercher une station ou une ville</label>
        <div className="flex h-[50px] items-center gap-2.5 rounded-2xl border border-ligne bg-brume px-4 focus-within:border-sauge">
          <SearchIcon className="shrink-0 text-ardoise" />
          <input
            id={`${listId}-input`}
            type="search"
            role="combobox"
            aria-expanded={showList}
            aria-controls={`${listId}-list`}
            aria-autocomplete="list"
            aria-activedescendant={showList ? `${listId}-opt-${active}` : undefined}
            autoComplete="off"
            placeholder={city ? `Une station ou une adresse à ${city.label}` : 'Une station, une ville'}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0) }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={onKeyDown}
            className="min-w-0 flex-1 bg-transparent text-[16px] text-encre outline-none placeholder:text-ardoise md:text-[15px]"
          />
        </div>
        {showList && (
          <ul id={`${listId}-list`} role="listbox" className="defilement absolute inset-x-0 top-[calc(100%+8px)] z-30 max-h-80 overflow-auto rounded-2xl border border-ligne bg-white p-1.5 shadow-fiche">
            {results.map((r, i) => (
              <li
                key={r.key}
                id={`${listId}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                aria-disabled={r.disabled || undefined}
                onMouseDown={(e) => { e.preventDefault(); choose(r) }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer flex-col rounded-xl px-3 py-2 ${i === active ? 'bg-menthe' : ''} ${r.disabled ? 'cursor-not-allowed opacity-60' : ''}`}
              >
                <span className="text-sm font-bold">{r.type === 'city' ? `Ville · ${r.label}` : r.label}</span>
                <span className="truncate text-xs text-ardoise">{r.sub}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="sr-only" aria-live="polite">{deferred.trim().length >= 2 ? `${results.length} résultat${results.length > 1 ? 's' : ''}` : ''}</p>
      </div>

      <section aria-labelledby={`${listId}-villes`} className="flex flex-col gap-2.5">
        <h2 id={`${listId}-villes`} className="etiquette">Villes</h2>
        <div className={`defilement flex gap-2 ${showAllCities ? 'max-h-48 flex-wrap overflow-auto' : 'overflow-x-auto md:flex-wrap md:overflow-visible'} -mx-5 px-5 pb-1 md:mx-0 md:px-0`}>
          {visibleCities.map((c) => {
            const on = c.name === city?.name
            return (
              <button
                key={c.name}
                type="button"
                disabled={c.empty}
                aria-pressed={on}
                title={c.empty ? 'Pas de données en ce moment' : `${c.count} stations`}
                onClick={() => onCity(c)}
                className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold transition-colors duration-300
                  ${on ? 'bg-sauge text-white' : 'border border-ligne bg-white text-encre hover:border-sauge'}
                  disabled:cursor-not-allowed disabled:border-dashed disabled:bg-transparent disabled:font-normal disabled:text-ardoise`}
              >
                {c.label}
                <span className="font-roboto text-xs font-normal opacity-80">{c.empty ? '·' : c.count}</span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => setShowAllCities((v) => !v)}
            aria-expanded={showAllCities}
            className="flex h-10 shrink-0 items-center gap-1 rounded-full border border-dashed border-[#C9C4BA] px-3.5 text-sm text-ardoise hover:text-encre"
          >
            {showAllCities ? 'Moins' : `+ ${cities.length - Math.min(5, activeCities.length)} villes`}
            <ChevronIcon width={16} height={16} className={`transition-transform ${showAllCities ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </section>

      <section aria-labelledby={`${listId}-stations`} className="flex min-h-0 flex-1 flex-col gap-2">
        <ModeToggle mode={mode} elecOnly={elecOnly} onMode={onMode} onElec={onElec} />
        <div className="mt-1 flex items-baseline justify-between">
          <h2 id={`${listId}-stations`} className="etiquette">{city ? `Au centre de ${city.label}` : 'Stations'}</h2>
          <span className="font-roboto text-xs text-ardoise">{mode === 'place' ? 'places · vélos' : elecOnly ? 'élec. · places' : 'vélos · places'}</span>
        </div>

        {status === 'loading' && (
          <ul className="flex flex-col gap-2" aria-label="Chargement des stations">
            {Array.from({ length: 6 }, (_, i) => <li key={i} className="anim-respire h-12 rounded-2xl bg-white/70" />)}
          </ul>
        )}

        {status !== 'loading' && city?.empty && (
          <p className="rounded-2xl bg-brume p-4 text-sm leading-relaxed text-ardoise">
            JCDecaux ne publie plus de données pour {city.label} en ce moment. Choisissez une autre ville.
          </p>
        )}

        {sorted.length > 0 && (
          <ul className="defilement -mx-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-auto px-2">
            {sorted.slice(0, limit).map((s) => {
              const on = s.id === selected?.id
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(s)}
                    aria-current={on || undefined}
                    className={`flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-colors duration-300 ${on ? 'bg-menthe' : 'hover:bg-brume'}`}
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${DOT[levelOf(amount(s, mode, elecOnly))]}`} aria-hidden="true" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-bold">{s.name}</span>
                      <span className="truncate text-xs text-ardoise">{s.address || 'Adresse non renseignée'}{s.dist != null ? ` · ${formatKm(s.dist)}` : ''}</span>
                    </span>
                    <span className="font-roboto text-sm font-bold tabular-nums">
                      <span aria-hidden="true">{mode === 'place' ? s.stands : elecOnly ? s.elec : s.bikes}<span className="font-normal text-ardoise"> · {mode === 'place' ? s.bikes : s.stands}</span></span>
                      <span className="sr-only">, {s.bikes} vélos dont {s.elec} électriques, {s.stands} places libres{s.open ? '' : ', station fermée'}</span>
                    </span>
                  </button>
                </li>
              )
            })}
            {sorted.length > limit && (
              <li>
                <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="mt-1 w-full rounded-2xl py-2.5 text-sm font-bold text-sauge hover:bg-brume">
                  Afficher {Math.min(PAGE, sorted.length - limit)} stations de plus
                </button>
              </li>
            )}
          </ul>
        )}
      </section>
      </>)}
      </div>

      <footer className="hidden flex-col gap-1 font-roboto text-[11px] leading-relaxed text-ardoise md:flex">
        <span>Données JCDecaux{time ? `, mises à jour à ${time}` : ''}</span>
        <span>
          Par <a className="underline-offset-2 hover:underline" href="https://patrktech.com" target="_blank" rel="noopener noreferrer">Patrick Namegni</a>
          {' · '}
          <a className="underline-offset-2 hover:underline" href="https://github.com/CodeShadowing95/velolibreservice" target="_blank" rel="noopener noreferrer">Code source sur GitHub</a>
        </span>
      </footer>
    </aside>
  )
}

Panel.propTypes = {
  city: PropTypes.object,
  cities: PropTypes.array.isRequired,
  stations: PropTypes.array.isRequired,
  selected: PropTypes.object,
  status: PropTypes.string.isRequired,
  updatedAt: PropTypes.instanceOf(Date),
  onCity: PropTypes.func.isRequired,
  onSelect: PropTypes.func.isRequired,
  expanded: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  view: PropTypes.string.isRequired,
  onView: PropTypes.func.isRequired,
  mode: PropTypes.oneOf(['velo', 'place']).isRequired,
  elecOnly: PropTypes.bool.isRequired,
  onMode: PropTypes.func.isRequired,
  onElec: PropTypes.func.isRequired,
  tripView: PropTypes.node,
  pulseView: PropTypes.node,
}
