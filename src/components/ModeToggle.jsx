import PropTypes from 'prop-types'
import { BikeIcon, BoltIcon, ParkingIcon } from './Icons'

// « Je cherche un vélo » ou « je cherche une place » : recolore toute la carte selon le besoin.
export default function ModeToggle({ mode, elecOnly, onMode, onElec }) {
  const seg = (on) => `flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-bold transition-colors duration-300 ${on ? 'bg-pastille text-encre shadow-doux' : 'text-ardoise hover:text-encre'}`
  return (
    <div className="flex items-center gap-2">
      <div role="group" aria-label="Je cherche" className="flex flex-1 gap-1 rounded-full bg-brume p-1">
        <button type="button" aria-pressed={mode === 'velo'} onClick={() => onMode('velo')} className={seg(mode === 'velo')}>
          <BikeIcon width={16} height={16} /> Un vélo
        </button>
        <button type="button" aria-pressed={mode === 'place'} onClick={() => onMode('place')} className={seg(mode === 'place')}>
          <ParkingIcon width={16} height={16} /> Une place
        </button>
      </div>
      <button
        type="button"
        aria-pressed={elecOnly}
        disabled={mode === 'place'}
        onClick={() => onElec(!elecOnly)}
        title="Uniquement les vélos électriques"
        className={`flex h-11 shrink-0 items-center gap-1 rounded-full px-3 text-[13px] font-bold transition-colors duration-300 disabled:opacity-40
          ${elecOnly && mode !== 'place' ? 'bg-abricot text-nuit' : 'border border-ligne bg-surface text-ardoise hover:text-encre'}`}
      >
        <BoltIcon width={15} height={15} /> Élec.
      </button>
    </div>
  )
}

ModeToggle.propTypes = {
  mode: PropTypes.oneOf(['velo', 'place']).isRequired,
  elecOnly: PropTypes.bool.isRequired,
  onMode: PropTypes.func.isRequired,
  onElec: PropTypes.func.isRequired,
}
