import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getPsychologistPath } from '../lib/slugs'
import { DateTime } from 'luxon'
import { ChevronLeft, ChevronRight, Building2, Video, CalendarDays } from 'lucide-react'
import { useSlots } from '../hooks/useSlots'
import { useBookingStore } from '../lib/store'
import { formatTime, getTimezoneLabel } from '../lib/dates'
import { useTimezoneStore } from '../lib/timezoneStore'

export default function CompactThreeDayCalendar({ psicologo }){
  const navigate = useNavigate()
  const { setPsicologo, setServicio, setFechaHoraIso } = useBookingStore()
  const { displayTimezone, isOutsideChile } = useTimezoneStore()

  const modalidades = Array.isArray(psicologo?.modalidades) && psicologo.modalidades.length
    ? psicologo.modalidades
    : ['online']
  const [selectedModality, setSelectedModality] = useState(() =>
    isOutsideChile && modalidades.includes('online') ? 'online' : modalidades[0]
  )
  const [dayOffset, setDayOffset] = useState(0)

  const defaultDur = useMemo(() => {
    const first = psicologo?.duraciones?.[0]
    return {
      duracionMin: Number(first?.minutos || 50),
      precio: Number(first?.precio ?? psicologo?.precio_base ?? 0),
    }
  }, [psicologo])

  const today = useMemo(() => DateTime.now().setZone(displayTimezone).startOf('day'), [displayTimezone])

  const days = useMemo(() => {
    return [0, 1, 2].map(i => {
      const dt = today.plus({ days: dayOffset + i }).setLocale('es')
      const isoDate = dt.toISODate()
      const isToday = dt.hasSame(today, 'day')
      const isTomorrow = dt.hasSame(today.plus({ days: 1 }), 'day')
      return {
        dt,
        isoDate,
        topLabel: isToday ? 'Hoy' : isTomorrow ? 'Mañana' : dt.toFormat('ccc').replace('.', ''),
        dateLabel: dt.toFormat('d LLL').replace('.', ''),
      }
    })
  }, [today, dayOffset])

  // Consulta única de 30 días por modalidad: permite navegación instantánea y detectar la fecha más cercana disponible
  const queryParams = useMemo(() => ({
    from: today.toISO(),
    to: today.plus({ days: 29 }).endOf('day').toISO(),
    duration: defaultDur.duracionMin,
    modality: selectedModality,
  }), [today, defaultDur.duracionMin, selectedModality])

  const { data, isLoading, isFetching, error } = useSlots(psicologo?.uid || psicologo?.id, queryParams)
  const loadingSlots = isLoading || isFetching
  const otherModality = selectedModality === 'online' ? 'presencial' : 'online'
  const offersOtherModality = modalidades.includes(otherModality)

  const now = DateTime.now().setZone(displayTimezone)
  const slotsByDate = useMemo(() => {
    const map = new Map()
    for (const s of data?.slots || []){
      const dt = DateTime.fromISO(s.start).setZone(displayTimezone)
      if (dt <= now) continue
      const key = dt.toISODate()
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(s)
    }
    return map
  }, [data?.slots, displayTimezone])

  // Primera fecha futura con disponibilidad dentro de los próximos 30 días
  const nearestAvailable = useMemo(() => {
    const dates = Array.from(slotsByDate.keys()).sort()
    if (!dates.length) return null
    const firstIso = dates[0]
    const dt = DateTime.fromISO(firstIso, { zone: displayTimezone }).setLocale('es')
    const diffDays = Math.max(0, Math.round(dt.diff(today, 'days').days))
    return {
      isoDate: firstIso,
      diffDays,
      label: dt.toFormat("ccc d LLL").replace('.', ''),
    }
  }, [slotsByDate, displayTimezone, today])

  const visibleHasSlots = days.some(d => (slotsByDate.get(d.isoDate) || []).length > 0)

  const jumpToNearestAvailable = () => {
    if (!nearestAvailable) return
    setDayOffset(Math.min(27, nearestAvailable.diffDays))
  }

  const handleSelectSlot = (slot) => {
    setPsicologo(psicologo)
    setServicio({
      duracionMin: defaultDur.duracionMin,
      precio: defaultDur.precio,
      modalidad: selectedModality,
    })
    setFechaHoraIso(slot.start)
    navigate(`/reservar/${psicologo.id}`)
  }

  return (
    <div className="flex flex-col justify-between h-full gap-3">
      {/* Cabecera: modalidad y navegación de 3 días */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {['online', 'presencial'].map(m => {
            const offered = modalidades.includes(m)
            const active = selectedModality === m
            return (
              <button
                key={m}
                type="button"
                disabled={!offered}
                aria-pressed={active}
                title={!offered ? `Este profesional no atiende en modalidad ${m}` : undefined}
                onClick={() => offered && setSelectedModality(m)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                  active
                    ? 'bg-brand text-white border-brand'
                    : offered
                      ? 'bg-white text-surface-muted border-surface-border hover:border-brand/50'
                      : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                }`}
              >
                {m === 'presencial' ? <Building2 size={12} aria-hidden="true" /> : <Video size={12} aria-hidden="true" />}
                <span className="capitalize">{m}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={dayOffset === 0}
            onClick={() => setDayOffset(o => Math.max(0, o - 3))}
            aria-label="3 días anteriores"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-surface-border bg-white text-surface-fg hover:border-brand disabled:opacity-35 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            disabled={dayOffset >= 24}
            onClick={() => setDayOffset(o => Math.min(24, o + 3))}
            aria-label="3 días siguientes"
            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-surface-border bg-white text-surface-fg hover:border-brand disabled:opacity-35 disabled:cursor-not-allowed transition"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {/* Grilla compacta de 3 columnas */}
      <div className="grid grid-cols-3 gap-2">
        {days.map(day => {
          const daySlots = slotsByDate.get(day.isoDate) || []
          const visibleSlots = daySlots.slice(0, 4)
          return (
            <div key={day.isoDate} className="rounded-xl bg-[#EAF5F6] border border-[#13B0B9]/30 p-2.5 flex flex-col gap-1.5">
              <div className="text-center pb-1.5 border-b border-[#13B0B9]/25">
                <div className="text-[11px] font-extrabold uppercase tracking-wide text-surface-fg">{day.topLabel}</div>
                <div className="text-xs font-semibold text-surface-muted capitalize">{day.dateLabel}</div>
              </div>

              {loadingSlots ? (
                <div className="space-y-1.5 py-1" aria-hidden="true">
                  <div className="h-8 rounded-lg bg-white/80 animate-pulse" />
                  <div className="h-8 rounded-lg bg-white/60 animate-pulse" />
                </div>
              ) : error ? (
                <div className="text-xs text-center text-surface-muted py-3">—</div>
              ) : visibleSlots.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  {visibleSlots.map(slot => (
                    <button
                      key={slot.start}
                      type="button"
                      onClick={() => handleSelectSlot(slot)}
                      aria-label={`Reservar con ${psicologo.nombre} el ${day.dateLabel} a las ${formatTime(slot.start, displayTimezone)}`}
                      className="w-full min-h-[36px] py-1.5 px-1 rounded-lg bg-white border-2 border-[#0D8E96]/55 text-xs font-extrabold text-[#07595F] shadow-sm hover:bg-[#0D8E96] hover:text-white hover:border-[#0D8E96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7C84] transition"
                    >
                      {formatTime(slot.start, displayTimezone)}
                    </button>
                  ))}
                  {daySlots.length > 4 && (
                    <button
                      type="button"
                      onClick={() => navigate(getPsychologistPath(psicologo))}
                      className="text-xs font-bold text-[#07595F] hover:underline pt-0.5 text-center"
                    >
                      +{daySlots.length - 4} más
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-xs font-semibold text-center text-slate-600 py-4">Sin horas</div>
              )}
            </div>
          )
        })}
      </div>

      {!loadingSlots && !error && !visibleHasSlots && (
        <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-[11px] text-surface-muted space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Sin horas <strong className="capitalize">{selectedModality}</strong> en estos 3 días.</span>
            {offersOtherModality && (
              <button
                type="button"
                onClick={() => setSelectedModality(otherModality)}
                className="font-bold text-[#0D8E96] hover:underline capitalize"
              >
                Probar {otherModality} →
              </button>
            )}
          </div>
          {nearestAvailable && (
            <button
              type="button"
              onClick={jumpToNearestAvailable}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand/10 border border-brand/35 px-2.5 py-1.5 text-xs font-bold text-[#07595F] hover:bg-brand hover:text-white transition"
            >
              <CalendarDays size={13} aria-hidden="true" />
              <span>Ir a la fecha más cercana disponible ({nearestAvailable.label})</span>
            </button>
          )}
        </div>
      )}

      <div className="flex items-center justify-between text-[11px] text-surface-muted pt-1 gap-2">
        <span className="truncate">Hora {getTimezoneLabel(displayTimezone)}</span>
        <button
          type="button"
          onClick={() => navigate(`/reservar/${psicologo.id}`)}
          className="font-semibold text-[#0E8C94] hover:underline"
        >
          Ver calendario completo →
        </button>
      </div>
    </div>
  )
}
