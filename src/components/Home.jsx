import { useEffect, useId, useMemo, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import CompanyLogo from './CompanyLogo'
import { ChevronIcon, CloseIcon, LocateIcon, Logo, MoonIcon, SearchIcon, SunIcon } from './Icons'
import { normalize } from '../lib/search'
import { percent, sortCompanies } from '../lib/stats'

const nf = (n) => n.toLocaleString('fr-FR')

const COLUMNS = [
  { key: 'company', label: 'Compagnie', first: 'asc', text: true },
  { key: 'count', label: 'Stations', first: 'desc', value: (c) => nf(c.count) },
  { key: 'bikes', label: 'Vélos disponibles', first: 'desc', value: (c) => nf(c.bikes) },
  { key: 'elecShare', label: 'Électriques', first: 'desc', value: (c) => percent(c.elecShare), bar: 'bg-abricot' },
  { key: 'emptyRate', label: 'Stations vides', first: 'asc', value: (c) => percent(c.emptyRate), bar: 'bg-galet' },
  { key: 'fill', label: 'Remplissage', first: 'desc', value: (c) => percent(c.fill), bar: 'bg-sauge' },
]

function Compare({ companies, onChoose }) {
  const [sort, setSort] = useState({ key: 'count', dir: 'desc' })
  const rows = useMemo(() => sortCompanies(companies, sort.key, sort.dir), [companies, sort])
  const toggle = (col) => setSort((s) => (s.key === col.key ? { key: col.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: col.key, dir: col.first }))

  return (
    <div className="defilement overflow-x-auto rounded-3xl border border-ligne bg-surface shadow-doux">
      <table className="w-full min-w-[760px] border-collapse text-left text-sm">
        <caption className="sr-only">Comparaison des compagnies en service, triable par colonne</caption>
        <thead>
          <tr className="border-b border-ligne">
            {COLUMNS.map((col) => {
              const on = sort.key === col.key
              return (
                <th key={col.key} scope="col" aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={`p-0 ${col.text ? '' : 'text-right'}`}>
                  <button type="button" onClick={() => toggle(col)} className={`etiquette flex h-12 w-full items-center gap-1 px-4 hover:text-encre ${col.text ? '' : 'justify-end'} ${on ? 'text-encre' : ''}`}>
                    {col.label}
                    <ChevronIcon width={14} height={14} className={`shrink-0 transition-transform duration-300 ${on ? 'opacity-100' : 'opacity-0'} ${on && sort.dir === 'asc' ? 'rotate-180' : ''}`} />
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.name} className="border-b border-ligne last:border-0 hover:bg-brume">
              <th scope="row" className="p-0 font-normal">
                <button type="button" onClick={() => onChoose(c)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left">
                  <CompanyLogo name={c.name} size="md" className="border border-ligne" />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{c.company}</span>
                    <span className="block truncate text-xs text-ardoise">{c.label}{c.country ? `, ${c.country}` : ''}</span>
                  </span>
                </button>
              </th>
              {COLUMNS.slice(1).map((col) => (
                <td key={col.key} className="px-4 text-right font-roboto tabular-nums">
                  {col.value(c)}
                  {col.bar && (
                    <span className="ml-auto mt-1 block h-1 w-20 overflow-hidden rounded-full bg-brume" aria-hidden="true">
                      <span className={`block h-full rounded-full ${col.bar}`} style={{ width: `${Math.round(c[col.key] * 100)}%` }} />
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
Compare.propTypes = { companies: PropTypes.array.isRequired, onChoose: PropTypes.func.isRequired }

// Accueil : on choisit d'abord sa compagnie, puis on voit ses stations sur la carte.
export default function Home({ open, companies, loading, current, onChoose, onLocate, locating, onClose, theme, onTheme }) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('liste')
  const id = useId()
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    ref.current?.focus()
    if (!onClose) return
    const esc = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [open, onClose])

  const q = normalize(query).trim()
  const match = (c) => !q || normalize(`${c.company} ${c.label} ${c.country}`).includes(q)
  const active = companies.filter((c) => !c.empty && match(c))
  const idle = companies.filter((c) => c.empty && match(c))
  const all = companies.filter((c) => !c.empty)
  const totals = all.reduce((t, c) => ({ stations: t.stations + c.count, bikes: t.bikes + c.bikes }), { stations: 0, bikes: 0 })

  const tabBtn = (key, label) => (
    <button type="button" role="tab" id={`${id}-tab-${key}`} aria-selected={tab === key} aria-controls={`${id}-vue`} onClick={() => setTab(key)}
      className={`h-10 rounded-xl px-5 text-sm font-bold transition-colors duration-300 ${tab === key ? 'bg-pastille text-encre shadow-doux' : 'text-ardoise hover:text-encre'}`}>
      {label}
    </button>
  )

  return (
    <section
      ref={ref}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-titre`}
      inert={open ? undefined : ''}
      className={`defilement fixed inset-0 z-40 overflow-y-auto bg-brume outline-none transition-[opacity,transform] duration-700 ease-doux ${open ? 'opacity-100' : 'pointer-events-none -translate-y-3 opacity-0'}`}
    >
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-8 px-5 pb-10 pt-6 md:px-10 md:pt-10">
        <header className="flex items-center gap-3">
          <Logo />
          <div className="flex flex-1 flex-col">
            <p className="text-[19px] font-black leading-tight tracking-[-0.01em]">Bikemapper</p>
            <p className="font-roboto text-xs text-ardoise">Vélos en libre-service, en direct</p>
          </div>
          <button type="button" onClick={onTheme} aria-pressed={theme === 'dark'} aria-label="Mode sombre" className="grid h-11 w-11 place-items-center rounded-full border border-ligne bg-surface shadow-badge hover:border-sauge">
            {theme === 'dark' ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
          </button>
          {onClose && (
            <button type="button" onClick={onClose} className="flex h-11 items-center gap-2 rounded-full border border-ligne bg-surface px-4 text-sm font-bold shadow-badge hover:border-sauge">
              <CloseIcon width={16} height={16} /> Retour à la carte
            </button>
          )}
        </header>

        <div className="flex flex-col gap-3">
          <h1 id={`${id}-titre`} className="max-w-3xl text-4xl font-black leading-[1.05] tracking-[-0.02em] md:text-6xl">Avec quelle compagnie roulez-vous&nbsp;?</h1>
          <p className="max-w-2xl text-base text-ardoise md:text-lg" aria-live="polite">
            {loading
              ? 'Chargement des compagnies…'
              : <>Choisissez une compagnie pour voir ses stations en direct : <strong className="font-roboto font-medium text-encre">{all.length}</strong> en service, <strong className="font-roboto font-medium text-encre">{nf(totals.stations)}</strong> stations, <strong className="font-roboto font-medium text-encre">{nf(totals.bikes)}</strong> vélos disponibles.</>}
          </p>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex h-[52px] shrink-0 items-center gap-2.5 rounded-2xl border border-ligne bg-surface px-4 focus-within:border-sauge md:flex-1">
            <SearchIcon className="shrink-0 text-ardoise" />
            <label htmlFor={`${id}-q`} className="sr-only">Filtrer par compagnie, ville ou pays</label>
            <input id={`${id}-q`} type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" placeholder="Vélo'v, Villo!, Séville, Irlande…" className="min-w-0 flex-1 bg-transparent text-[16px] text-encre outline-none placeholder:text-ardoise" />
          </div>
          <button type="button" onClick={onLocate} disabled={loading || locating} className="flex h-[52px] items-center justify-center gap-2 rounded-2xl bg-sauge px-6 text-[15px] font-bold text-white hover:bg-sauge/85 disabled:opacity-60">
            <LocateIcon className={locating ? 'anim-respire' : ''} /> {locating ? 'Recherche…' : 'Autour de moi'}
          </button>
          <div role="tablist" aria-label="Affichage" className="flex gap-1 self-start rounded-2xl bg-ligne/60 p-1 md:self-auto">
            {tabBtn('liste', 'Compagnies')}
            {tabBtn('comparer', 'Comparer')}
          </div>
        </div>

        <div id={`${id}-vue`} role="tabpanel" aria-labelledby={`${id}-tab-${tab}`} className="flex flex-col gap-6">
          {tab === 'comparer' && active.length > 0 && <Compare companies={active} onChoose={onChoose} />}

          {tab === 'liste' && (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {loading && Array.from({ length: 6 }, (_, i) => <li key={i} className="anim-respire h-[132px] rounded-3xl bg-surface/70" />)}
              {active.map((c, i) => {
                const on = c.name === current
                return (
                  <li key={c.name} className="anim-monte" style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
                    <button type="button" onClick={() => onChoose(c)} aria-current={on || undefined}
                      className={`group flex h-full w-full flex-col gap-4 rounded-3xl border bg-surface p-4 text-left shadow-badge transition-[transform,box-shadow,border-color] duration-300 ease-doux hover:-translate-y-0.5 hover:border-sauge hover:shadow-panneau ${on ? 'border-sauge' : 'border-transparent'}`}>
                      <span className="flex items-center gap-3">
                        <CompanyLogo name={c.name} size="lg" className="border border-ligne" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xl font-black leading-tight tracking-[-0.01em]">{c.company}</span>
                          <span className="block truncate text-sm text-ardoise">{c.label}{c.country ? `, ${c.country}` : ''}</span>
                        </span>
                        <ChevronIcon className="-rotate-90 shrink-0 text-galet transition-transform duration-300 group-hover:translate-x-1 group-hover:text-sauge-fonce" />
                      </span>
                      <span className="flex gap-5 font-roboto text-xs text-ardoise">
                        <span><strong className="block text-lg font-medium leading-tight text-encre">{nf(c.count)}</strong>stations</span>
                        <span><strong className="block text-lg font-medium leading-tight text-encre">{nf(c.bikes)}</strong>vélos disponibles</span>
                        <span><strong className="block text-lg font-medium leading-tight text-encre">{nf(c.elec)}</strong>électriques</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {!loading && active.length === 0 && (
            <p className="rounded-2xl bg-surface px-5 py-4 text-sm text-ardoise">Aucune compagnie en service ne correspond à « {query} ».</p>
          )}

          {idle.length > 0 && (
            <div>
              <h2 className="etiquette mb-2">Pas de données en ce moment</h2>
              <ul className="flex flex-wrap gap-2">
                {idle.map((c) => (
                  <li key={c.name} className="flex h-9 items-center rounded-full border border-dashed border-galet px-3.5 text-sm text-ardoise">{c.company === c.label ? c.label : `${c.company} · ${c.label}`}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <footer className="mt-auto flex flex-wrap gap-x-2 pt-4 font-roboto text-xs text-ardoise">
          <span>Données JCDecaux en temps réel.</span>
          <span>Par <a className="underline hover:text-encre" href="https://patrktech.com" target="_blank" rel="noopener noreferrer">Patrick Namegni</a>.</span>
        </footer>
      </div>
    </section>
  )
}

Home.propTypes = {
  open: PropTypes.bool.isRequired,
  companies: PropTypes.array.isRequired,
  loading: PropTypes.bool,
  current: PropTypes.string,
  onChoose: PropTypes.func.isRequired,
  onLocate: PropTypes.func.isRequired,
  theme: PropTypes.string.isRequired,
  onTheme: PropTypes.func.isRequired,
  locating: PropTypes.bool,
  onClose: PropTypes.func,
}
