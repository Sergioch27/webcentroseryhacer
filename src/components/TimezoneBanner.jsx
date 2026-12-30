import { Globe, Video, ArrowLeftRight } from 'lucide-react'
import { CHILE_TZ, getTimezoneCity, getTimezoneLabel } from '../lib/dates'
import { useTimezoneStore } from '../lib/timezoneStore'

export default function TimezoneBanner({ compact = false, showOnlineHint = true }){
  const { userTimezone, isOutsideChile, displayTimezone, toggleDisplayTimezone } = useTimezoneStore()
  const showingChile = displayTimezone === CHILE_TZ
  const activeLabel = getTimezoneLabel(displayTimezone)
  const userCity = getTimezoneCity(userTimezone)

  if (!isOutsideChile) {
    if (compact) {
      return (
        <div className="inline-flex items-center gap-1.5 text-xs text-surface-muted">
          <Globe size={13} className="text-brand shrink-0" aria-hidden="true" />
          <span>Horarios en hora de Chile ({activeLabel})</span>
        </div>
      )
    }
    return null
  }

  return (
    <div
      className={`rounded-xl border border-secondary/30 bg-gradient-to-r from-[#EFE6FB]/80 via-white to-[#DFF5F6]/80 ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-xs sm:text-sm'
      } flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}
    >
      <div className="flex items-start sm:items-center gap-2 text-surface-fg">
        <Globe size={compact ? 15 : 17} className="text-secondary shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <div className="leading-snug">
          <span>
            Horarios mostrados en <strong>{activeLabel}</strong>
            {!showingChile ? ` (tu zona horaria: ${userCity})` : ` (hora de Chile)`}.
          </span>
          {showOnlineHint && (
            <span className="inline-flex items-center gap-1 ml-1.5 font-semibold text-[#552691]">
              <Video size={13} aria-hidden="true" />
              Recomendamos modalidad Online.
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={toggleDisplayTimezone}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-secondary/40 bg-white px-2.5 py-1.5 text-xs font-bold text-[#552691] hover:bg-[#EFE6FB]/60 transition shrink-0"
      >
        <ArrowLeftRight size={13} aria-hidden="true" />
        <span>{showingChile ? `Cambiar a ${userCity}` : 'Ver en hora de Chile'}</span>
      </button>
    </div>
  )
}
