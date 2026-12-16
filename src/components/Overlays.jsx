import PropTypes from 'prop-types'
import { AlertIcon, Logo, PlaneIcon } from './Icons'
import { formatKm } from '../lib/geo'

// Ouverture : le logo se dessine pendant le chargement, puis la brume se dissipe.
export function Intro({ done }) {
  return (
    <div
      aria-hidden={done}
      className={`fixed inset-0 z-50 grid place-items-center bg-brume transition-opacity duration-700 ease-doux ${done ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
    >
      <div className={`flex flex-col items-center gap-5 transition-transform duration-700 ease-doux ${done ? '-translate-y-3 scale-95' : ''}`}>
        <Logo size={72} animated />
        <div className="flex flex-col items-center gap-1">
          <p className="text-3xl font-black tracking-[-0.02em]">Bikemapper</p>
          <p role="status" className="font-roboto text-sm text-ardoise">Chargement des stations…</p>
        </div>
      </div>
    </div>
  )
}
Intro.propTypes = { done: PropTypes.bool.isRequired }

// Étiquette affichée pendant un vol entre deux villes.
export function FlightBadge({ flight }) {
  return (
    <div
      role="status"
      className={`pointer-events-none absolute left-1/2 top-4 z-20 flex h-11 -translate-x-1/2 items-center gap-2.5 rounded-full bg-encre/90 px-[18px] text-[15px] font-bold text-brume transition-[opacity,transform] duration-500 ease-doux max-md:top-auto max-md:bottom-[228px] md:top-[84px] ${flight ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'}`}
    >
      {flight && (
        <>
          <PlaneIcon width={18} height={18} />
          <span>Vol vers {flight.label}</span>
          {flight.km > 1 && <span className="font-roboto text-[13px] font-normal opacity-75">{formatKm(flight.km)}</span>}
        </>
      )}
    </div>
  )
}
FlightBadge.propTypes = { flight: PropTypes.object }

export function Legend({ mode, elecOnly, hidden }) {
  const what = mode === 'place' ? 'places' : elecOnly ? 'vélos élec.' : 'vélos'
  const none = mode === 'place' ? 'aucune place' : elecOnly ? 'aucun vélo élec.' : 'aucun vélo'
  return (
    <div className={`verre pointer-events-auto absolute bottom-6 right-6 z-10 hidden items-center gap-3.5 rounded-full px-4 py-2.5 font-roboto text-xs text-encre transition-opacity duration-300 lg:flex ${hidden ? 'opacity-0' : ''}`} aria-hidden={hidden}>
      <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-sauge" />5 {what} et +</span>
      <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-abricot" />1 à 4</span>
      <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-galet" />{none} ou fermée</span>
    </div>
  )
}
Legend.propTypes = { mode: PropTypes.string.isRequired, elecOnly: PropTypes.bool, hidden: PropTypes.bool }

export function Toast({ message, action, onAction }) {
  return (
    <div
      role="alert"
      className={`pointer-events-auto absolute left-1/2 top-[68px] z-40 md:top-[84px] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-2xl bg-encre px-4 py-3 text-sm text-brume shadow-fiche transition-[opacity,transform] duration-500 ease-doux ${message ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-3 opacity-0'}`}
    >
      {message && (
        <>
          <AlertIcon width={18} height={18} className="shrink-0 text-abricot" />
          <span>{message}</span>
          {action && <button type="button" onClick={onAction} className="shrink-0 rounded-full bg-brume/15 px-3 py-1.5 font-bold hover:bg-brume/25">{action}</button>}
        </>
      )}
    </div>
  )
}
Toast.propTypes = { message: PropTypes.string, action: PropTypes.string, onAction: PropTypes.func }
