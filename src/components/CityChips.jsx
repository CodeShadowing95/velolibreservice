import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { ChevronIcon } from './Icons'
import CompanyLogo from './CompanyLogo'

const Arrow = ({ dir, ...props }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d={dir === 'left' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} />
  </svg>
)
Arrow.propTypes = { dir: PropTypes.oneOf(['left', 'right']).isRequired }

// Badges des compagnies (Vélo'v, Villo!…) posés sur la carte : chaque badge affiche
// les stations de la compagnie choisie.
export default function CityChips({ city, cities, onCity, onHome, hiddenOnMobile = false }) {
  const [open, setOpen] = useState(false)
  const [edges, setEdges] = useState({ left: false, right: false })
  const ref = useRef(null)
  const rowRef = useRef(null)

  // Flèches visibles seulement quand la rangée dépasse d'un côté ou de l'autre.
  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const update = () => setEdges({
      left: row.scrollLeft > 4,
      right: row.scrollLeft + row.clientWidth < row.scrollWidth - 4,
    })
    update()
    row.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(row)
    return () => { row.removeEventListener('scroll', update); ro.disconnect() }
  }, [cities.length])

  const scrollBy = (dir) => {
    const row = rowRef.current
    if (row) row.scrollBy({ left: dir * row.clientWidth * 0.7, behavior: 'smooth' })
  }
  const active = cities.filter((c) => !c.empty)
  const empty = cities.filter((c) => c.empty)

  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  // Garde la ville active visible dans la rangée (utile sur mobile).
  useEffect(() => {
    ref.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [city?.name])

  const choose = (c) => { onCity(c); setOpen(false) }

  // Chaque badge porte sa propre ombre ; la rangée n'en a aucune.
  const chip = (on, logo = true) => `flex h-10 shrink-0 items-center gap-2 rounded-full ${logo ? 'pl-1.5 pr-4' : 'px-4'} text-sm font-bold shadow-badge transition-colors duration-300
    ${on ? 'bg-sauge text-white' : 'verre text-encre hover:bg-surface'}`

  if (!cities.length) return null

  return (
    <nav
      ref={ref}
      aria-label="Compagnies de vélos en libre-service"
      className={`absolute left-4 right-[76px] top-4 z-20 transition-opacity duration-300 md:left-[420px] md:right-[96px] md:top-6 md:visible md:opacity-100 ${hiddenOnMobile ? 'invisible opacity-0' : ''}`}
    >
      <div
        ref={rowRef}
        className="-mx-3 -mt-3 flex gap-2 overflow-x-auto scroll-smooth px-3 pb-4 pt-3 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]"
        style={{ maskImage: `linear-gradient(to right, ${edges.left ? 'transparent, #000 56px' : '#000'}, ${edges.right ? '#000 calc(100% - 56px), transparent' : '#000'})` }}
      >
        {active.map((c) => {
          const on = c.name === city?.name
          return (
            <button key={c.name} type="button" aria-pressed={on} onClick={() => choose(c)} title={`${c.company}, ${c.label} : ${c.count} stations`} className={chip(on)}>
              <CompanyLogo name={c.name} className="!rounded-full" />
              {c.company}
              <span className="text-xs font-normal opacity-80">{c.label}</span>
            </button>
          )
        })}
        <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((v) => !v)} className={`${chip(false, false)} font-normal text-ardoise`}>
          Toutes les compagnies
          <ChevronIcon width={16} height={16} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {['left', 'right'].map((dir) => (
        <button
          key={dir}
          type="button"
          onClick={() => scrollBy(dir === 'left' ? -1 : 1)}
          aria-label={dir === 'left' ? 'Compagnies précédentes' : 'Compagnies suivantes'}
          tabIndex={-1}
          className={`verre absolute top-0 grid h-10 w-10 place-items-center rounded-full text-encre shadow-badge transition-opacity duration-300 hover:bg-surface ${dir === 'left' ? 'left-0' : 'right-0'} ${edges[dir] ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        >
          <Arrow dir={dir} />
        </button>
      ))}

      {open && (
        <div className="verre defilement absolute left-0 top-12 max-h-[60dvh] w-[min(440px,100%)] overflow-auto rounded-2xl p-3 shadow-fiche">
          <p className="etiquette mb-1 px-2 pt-1">Compagnies en service</p>
          <ul>
            {active.map((c) => {
              const on = c.name === city?.name
              return (
                <li key={c.name}>
                  <button type="button" aria-pressed={on} onClick={() => choose(c)} className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors duration-200 ${on ? 'bg-sauge text-white' : 'hover:bg-surface'}`}>
                    <CompanyLogo name={c.name} size="md" className="border border-ligne" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{c.company}</span>
                      <span className={`block truncate text-xs ${on ? 'opacity-90' : 'text-ardoise'}`}>{c.label}{c.country ? `, ${c.country}` : ''}</span>
                    </span>
                    <span className={`shrink-0 font-roboto text-xs ${on ? 'opacity-90' : 'text-ardoise'}`}>{c.count} stations</span>
                  </button>
                </li>
              )
            })}
          </ul>
          {onHome && (
            <button type="button" onClick={() => { setOpen(false); onHome() }} className="mt-2 flex h-11 w-full items-center justify-center rounded-xl border border-ligne bg-surface text-sm font-bold hover:border-sauge">
              Accueil et comparaison des compagnies
            </button>
          )}
          {empty.length > 0 && (
            <>
              <p className="etiquette mb-2 mt-3 px-2">Pas de données en ce moment</p>
              <div className="flex flex-wrap gap-2 px-2 pb-1">
                {empty.map((c) => (
                  <span key={c.name} className="flex h-9 items-center rounded-full border border-dashed border-galet px-3.5 text-sm text-ardoise">{c.company === c.label ? c.label : `${c.company} · ${c.label}`}</span>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </nav>
  )
}

CityChips.propTypes = {
  city: PropTypes.object,
  cities: PropTypes.array.isRequired,
  onCity: PropTypes.func.isRequired,
  onHome: PropTypes.func,
  hiddenOnMobile: PropTypes.bool,
}
