import PropTypes from 'prop-types'
import { companyLogo } from '../lib/logos'

const SIZES = {
  sm: 'h-7 w-11 rounded-lg px-1.5 py-0.5',
  md: 'h-10 w-16 rounded-xl p-1',
  lg: 'h-12 w-[76px] rounded-xl p-1.5',
}

// Logo d'une compagnie sur une vignette blanche : les logos ont des formats et des
// fonds très différents, la vignette leur donne le même gabarit.
export default function CompanyLogo({ name, size = 'sm', className = '' }) {
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden bg-white ${SIZES[size]} ${className}`}>
      <img src={companyLogo(name)} alt="" loading="lazy" decoding="async" className="max-h-full max-w-full rounded-[inherit] object-contain" />
    </span>
  )
}

CompanyLogo.propTypes = {
  name: PropTypes.string.isRequired,
  size: PropTypes.oneOf(['sm', 'md', 'lg']),
  className: PropTypes.string,
}
