import { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { LayersIcon, LocateIcon, MinusIcon, MoonIcon, PlusIcon, RecenterIcon, SunIcon } from './Icons'
import { MAP_STYLES } from '../lib/mapLayers'

const thumbs = import.meta.glob('../assets/MapStyles/*.webp', { eager: true, query: '?url', import: 'default' })
const THUMB = { clair: 'light', rues: 'streets', sombre: 'dark', satellite: 'satellite_streets', '3d': 'standard' }

const btn = 'grid h-12 w-12 place-items-center text-encre transition-colors hover:bg-surface disabled:opacity-50'

export default function MapControls({ onZoomIn, onZoomOut, onLocate, locating, onRecenter, styleId, onStyle, theme, onTheme, hiddenOnMobile = false }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  return (
    <div ref={ref} className={`pointer-events-auto absolute right-4 top-4 z-20 flex flex-col items-end gap-2.5 transition-opacity duration-300 md:right-6 md:top-6 md:visible md:opacity-100 ${hiddenOnMobile ? 'invisible opacity-0' : ''}`}>
      <div className="verre flex flex-col overflow-hidden rounded-2xl shadow-doux">
        <button type="button" className={btn} onClick={onZoomIn} aria-label="Zoomer"><PlusIcon /></button>
        <span className="mx-2.5 h-px bg-ligne" />
        <button type="button" className={btn} onClick={onZoomOut} aria-label="Dézoomer"><MinusIcon /></button>
      </div>
      <button type="button" className={`verre ${btn} rounded-2xl shadow-doux`} onClick={onLocate} disabled={locating} aria-label="Trouver la station la plus proche de moi">
        <LocateIcon className={locating ? 'anim-respire' : ''} />
      </button>
      <button type="button" className={`verre ${btn} rounded-2xl shadow-doux`} onClick={onRecenter} aria-label="Recentrer sur la ville">
        <RecenterIcon />
      </button>
      <button type="button" className={`verre ${btn} rounded-2xl shadow-doux`} onClick={onTheme} aria-pressed={theme === 'dark'} aria-label="Mode sombre">
        {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
      </button>
      <div className="relative">
        <button type="button" className={`verre ${btn} rounded-2xl shadow-doux`} onClick={() => setOpen((v) => !v)} aria-label="Style de carte" aria-expanded={open} aria-haspopup="true">
          <LayersIcon />
        </button>
        <div
          role="group"
          aria-label="Styles de carte"
          className={`verre absolute right-14 top-0 grid w-[296px] grid-cols-3 gap-2 rounded-2xl p-2.5 shadow-fiche transition-[opacity,transform] duration-300 ease-doux ${open ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0'}`}
        >
          {MAP_STYLES.map((s) => {
            const on = s.id === styleId
            return (
              <button
                key={s.id}
                type="button"
                tabIndex={open ? 0 : -1}
                aria-pressed={on}
                onClick={() => { onStyle(s.id); setOpen(false) }}
                className={`flex flex-col items-center gap-1 rounded-xl p-1.5 text-xs font-bold transition-colors ${on ? 'bg-menthe text-sauge-fonce' : 'hover:bg-brume'}`}
              >
                <img src={thumbs[`../assets/MapStyles/${THUMB[s.id]}.webp`]} alt="" width="80" height="56" loading="lazy" className="h-14 w-full rounded-lg object-cover" />
                {s.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

MapControls.propTypes = {
  hiddenOnMobile: PropTypes.bool,
  onZoomIn: PropTypes.func.isRequired,
  onZoomOut: PropTypes.func.isRequired,
  onLocate: PropTypes.func.isRequired,
  locating: PropTypes.bool,
  onRecenter: PropTypes.func.isRequired,
  styleId: PropTypes.string.isRequired,
  onStyle: PropTypes.func.isRequired,
  theme: PropTypes.string.isRequired,
  onTheme: PropTypes.func.isRequired,
}
