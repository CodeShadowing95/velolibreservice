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

export const BikeIcon = I(<><circle cx="6" cy="16" r="3.5" /><circle cx="18" cy="16" r="3.5" /><path d="M6 16l4-7h5l3 7M10 9 8.5 6.5H7M14 6h2" /></>)
export const ParkingIcon = I(<><rect x="4" y="3" width="16" height="18" rx="4" /><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3" /></>)
export const BoltIcon = I(<path d="M13 3 5 13h6l-1 8 8-10h-6l1-8Z" />)
export const WalkIcon = I(<><circle cx="13" cy="4.5" r="1.8" /><path d="m9 21 2.5-6.5L14 16v5M11.5 14.5 12 9l-3.5 2-1 3M12 9l2.5 3 3 1" /></>)
export const PlayIcon = I(<path d="M8 5.5v13l10-6.5-10-6.5Z" fill="currentColor" />)
export const PauseIcon = I(<><path d="M8 5v14M16 5v14" strokeWidth="3" /></>)
export const SwapIcon = I(<><path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" /></>)
export const PulseIcon = I(<path d="M3 12h4l2.5-6 5 12 2.5-6h4" />)
export const SunIcon = I(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>)
export const MoonIcon = I(<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />)
export const PinIcon = I(<><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>)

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
