import { useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { AlertIcon, CardIcon, CloseIcon, RouteIcon, ShareIcon } from './Icons'
import { amount, unit } from '../lib/availability'
import { formatKm } from '../lib/geo'

function Stat({ value, label, tone }) {
  const t = tone === 'menthe' ? 'bg-menthe text-sauge-fonce' : 'bg-brume text-encre'
  return (
    <div className={`flex flex-1 flex-col gap-0.5 rounded-2xl px-4 py-3 ${t}`}>
      <span className="font-roboto text-[28px] font-bold leading-none tabular-nums">{value}</span>
      <span className="text-[13px] opacity-90">{label}</span>
    </div>
  )
}
Stat.propTypes = { value: PropTypes.number.isRequired, label: PropTypes.string.isRequired, tone: PropTypes.string }

export default function StationCard({ station, cityLabel, onClose, onShare, mode, elecOnly, fallback, onSelect }) {
  const [copied, setCopied] = useState(false)
  const lastRef = useRef(null)
  if (station) lastRef.current = station
  const visible = !!station
  const s = station ?? lastRef.current // garde le contenu pendant l'animation de sortie

  const share = async () => {
    const done = await onShare(s)
    if (done === 'copied') {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  const status = !s ? '' : !s.open ? 'Station fermée' : !s.connected ? 'Ouverte · hors connexion' : 'Ouverte · données en direct'
  const statusColor = s && s.open ? 'text-sauge-fonce' : 'text-abricot-texte'
  const n = s ? amount(s, mode, elecOnly) : 0
  const lastFallback = useRef(null)
  if (station) lastFallback.current = fallback
  const plan = station ? fallback : lastFallback.current
  const need = mode === 'place' ? 'place libre' : elecOnly ? 'vélo électrique' : 'vélo'
  const route = s ? `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}&travelmode=walking` : '#'

  return (
    <section
      aria-label="Station sélectionnée"
      aria-hidden={!visible}
      inert={visible ? undefined : ''}
      className={`verre absolute inset-x-0 bottom-0 z-30 flex flex-col gap-4 rounded-t-[28px] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 shadow-fiche transition-[opacity,transform] duration-500 ease-doux
        md:bottom-6 md:left-[420px] md:right-auto md:w-[min(620px,calc(100vw-520px))] md:rounded-3xl md:px-6 md:pt-6
        ${visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-10 opacity-0'}`}
    >
      {s && (
        <>
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1" aria-live="polite">
              <span className={`etiquette ${statusColor}`}>{status}</span>
              <h2 className="text-2xl font-black leading-tight tracking-[-0.01em]">{s.name}</h2>
              <p className="text-sm text-ardoise">{s.address || 'Adresse non renseignée'} · {cityLabel}</p>
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer la fiche" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brume hover:bg-ligne">
              <CloseIcon width={18} height={18} />
            </button>
          </div>

          {plan && n <= 1 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-abricot/15 px-4 py-3">
              <AlertIcon width={18} height={18} className="shrink-0 text-abricot-texte" />
              <p className="min-w-0 flex-1 text-sm leading-snug">
                <b>{!s.open ? 'Station fermée.' : n === 0 ? `Plus aucun ${need} ici.` : `Un seul ${need} : il peut partir avant vous.`}</b>{' '}
                Plan B : <b>{plan.station.name}</b> à {formatKm(plan.km)}, {plan.n} {unit(mode, elecOnly, plan.n)}.
              </p>
              <button type="button" onClick={() => onSelect(plan.station)} className="h-9 shrink-0 rounded-full bg-encre px-4 text-sm font-bold text-brume hover:bg-encre/85">
                Y aller
              </button>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
            <div className="flex flex-1 gap-2.5">
              <Stat value={s.mech} label="mécaniques" tone={mode === 'velo' && !elecOnly ? 'menthe' : undefined} />
              <Stat value={s.elec} label="électriques" tone={mode === 'velo' ? 'menthe' : undefined} />
              <Stat value={s.stands} label="places libres" tone={mode === 'place' ? 'menthe' : undefined} />
            </div>
            <div className="flex gap-2.5 sm:flex-col sm:justify-center">
              <a href={route} target="_blank" rel="noopener noreferrer" className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-sauge px-5 text-[15px] font-bold text-white hover:bg-sauge/85">
                <RouteIcon width={18} height={18} /> Itinéraire
              </a>
              <button type="button" onClick={share} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-ligne bg-surface px-5 text-[15px] font-bold hover:border-sauge">
                <ShareIcon width={18} height={18} /> {copied ? 'Lien copié' : 'Partager'}
              </button>
            </div>
          </div>

          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-roboto text-xs text-ardoise">
            <span>{s.capacity} emplacements au total</span>
            <span className="flex items-center gap-1.5"><CardIcon width={14} height={14} /> {s.banking ? 'Paiement par carte sur place' : 'Pas de terminal de paiement'}</span>
          </p>
        </>
      )}
    </section>
  )
}

StationCard.propTypes = {
  station: PropTypes.object,
  cityLabel: PropTypes.string,
  onClose: PropTypes.func.isRequired,
  onShare: PropTypes.func.isRequired,
  mode: PropTypes.oneOf(['velo', 'place']).isRequired,
  elecOnly: PropTypes.bool.isRequired,
  fallback: PropTypes.object,
  onSelect: PropTypes.func.isRequired,
}
