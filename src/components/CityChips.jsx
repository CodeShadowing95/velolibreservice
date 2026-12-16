import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { ChevronIcon } from './Icons'

// Badges des villes posés sur la carte, à la manière des catégories de Google Maps.
export default function CityChips({ city, cities, onCity, hiddenOnMobile = false }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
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

  const chip = (on) => `flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold shadow-doux transition-colors duration-300
    ${on ? 'bg-sauge text-white' : 'verre text-encre hover:bg-white'}`

  if (!cities.length) return null

  return (
    <nav
      ref={ref}
      aria-label="Villes"
      className={`absolute left-4 right-[76px] top-4 z-20 transition-opacity duration-300 md:left-[420px] md:right-[96px] md:top-6 md:visible md:opacity-100 ${hiddenOnMobile ? 'invisible opacity-0' : ''}`}
    >
      <div className="defilement flex gap-2 overflow-x-auto pb-2 [mask-image:linear-gradient(to_right,#000_calc(100%-40px),transparent)] [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        {active.map((c) => {
          const on = c.name === city?.name
          return (
            <button key={c.name} type="button" aria-pressed={on} onClick={() => choose(c)} title={`${c.count} stations`} className={chip(on)}>
              {c.label}
              <span className="font-roboto text-xs font-normal opacity-75">{c.count}</span>
            </button>
          )
        })}
        <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((v) => !v)} className={`${chip(false)} mr-10 font-normal text-ardoise`}>
          Toutes les villes
          <ChevronIcon width={16} height={16} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <div className="verre defilement absolute left-0 top-12 max-h-[60dvh] w-[min(420px,100%)] overflow-auto rounded-2xl p-4 shadow-fiche">
          <p className="etiquette mb-2">En service</p>
          <div className="flex flex-wrap gap-2">
            {active.map((c) => (
              <button key={c.name} type="button" onClick={() => choose(c)} className={`flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold ${c.name === city?.name ? 'bg-sauge text-white' : 'border border-ligne bg-white hover:border-sauge'}`}>
                {c.label}<span className="font-roboto text-xs font-normal opacity-75">{c.count}</span>
              </button>
            ))}
          </div>
          {empty.length > 0 && (
            <>
              <p className="etiquette mb-2 mt-4">Pas de données en ce moment</p>
              <div className="flex flex-wrap gap-2">
                {empty.map((c) => (
                  <span key={c.name} className="flex h-9 items-center rounded-full border border-dashed border-[#C9C4BA] px-3.5 text-sm text-ardoise">{c.label}</span>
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
  hiddenOnMobile: PropTypes.bool,
}
