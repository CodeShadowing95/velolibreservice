import PropTypes from 'prop-types'

/* Icônes au trait (24 × 24), décoratives par défaut : le libellé est porté par le bouton. */
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false }
const I = (paths) => function Icon(props) { return <svg {...base} {...props}>{paths}</svg> }

export const SearchIcon = I(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>)
export const PlusIcon = I(<path d="M12 5v14M5 12h14" />)
export const MinusIcon = I(<path d="M5 12h14" />)
export const CloseIcon = I(<path d="M6 6l12 12M18 6 6 18" />)
export const LocateIcon = I(<><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></>)
export const LayersIcon = I(<><path d="M12 3 3 8l9 5 9-5-9-5Z" /><path d="m3 13 9 5 9-5" /></>)
export const RecenterIcon = I(<><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" /><circle cx="12" cy="12" r="2.5" /></>)
export const RouteIcon = I(<><circle cx="6" cy="19" r="2" /><circle cx="18" cy="5" r="2" /><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7" /></>)
export const ShareIcon = I(<><path d="M12 3v13M7 8l5-5 5 5" /><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></>)
export const ChevronIcon = I(<path d="m6 9 6 6 6-6" />)
export const CardIcon = I(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /></>)
export const PlaneIcon = I(<><path d="M3 17c4-8 14-8 18 0" /><circle cx="21" cy="17" r="1.5" fill="currentColor" /></>)
export const AlertIcon = I(<><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></>)

export function Logo({ size = 36, animated = false }) {
  const cls = animated ? 'anim-trace' : undefined
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" focusable="false">
      <rect width="36" height="36" rx="11" fill="#2E6B5E" />
      <circle className={cls} cx="12" cy="22" r="5" fill="none" stroke="#fff" strokeWidth="2" />
      <circle className={cls} cx="25" cy="22" r="5" fill="none" stroke="#fff" strokeWidth="2" style={{ animationDelay: '.15s' }} />
      <path className={cls} d="M12 22l5-9h6l2 9M17 13l-2-3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animationDelay: '.3s' }} />
    </svg>
  )
}

Logo.propTypes = { size: PropTypes.number, animated: PropTypes.bool }
