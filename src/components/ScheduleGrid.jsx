import { useEffect, useMemo, useState } from 'react'
import { DateTime } from 'luxon'
import { ChevronLeft, ChevronRight, Clock, CalendarDays, Sunrise, Sun, Moon, AlertCircle } from 'lucide-react'
import { useSlots } from '../hooks/useSlots'
import { formatTime, getTimezoneLabel } from '../lib/dates'
import { useTimezoneStore } from '../lib/timezoneStore'
import TimezoneBanner from './TimezoneBanner'

function groupByPeriod(slots, zone){
  const morning = []
  const afternoon = []
  const evening = []
  for (const s of slots){
    const hour = DateTime.fromISO(s.start).setZone(zone).hour
    if (hour < 12) morning.push(s)
    else if (hour < 18) afternoon.push(s)
    else evening.push(s)
  }
  return [
    { key: 'morning', label: 'Mañana', icon: Sunrise, items: morning },
    { key: 'afternoon', label: 'Tarde', icon: Sun, items: afternoon },
    { key: 'evening', label: 'Noche', icon: Moon, items: evening },
  ].filter(g => g.items.length > 0)
}

export default function ScheduleGrid({
  psicologoUid,
  duration,
  modality,
  availableModalities = [],
  onChangeModality,
  onSelect,
}){
  const { displayTimezone } = useTimezoneStore()
  const today = useMemo(() => DateTime.now().setZone(displayTimezone).startOf('day'), [displayTimezone])
  const [weekOffset, setWeekOffset] = useState(0)
  const otherModality = modality === 'online' ? 'presencial' : 'online'
  const canSwitchModality = Boolean(onChangeModality && availableModalities.includes(otherModality))

  // Consulta única de 30 días desde hoy (máx. 4 semanas) para navegar al instante y localizar la fecha más cercana disponible
  const queryParams = useMemo(() => {
    const start = today
    const end = start.plus({ days: 29 }).endOf('day')
    return {
      from: start.toISO(),
      to: end.toISO(),
      duration,
      modality,
    }
  }, [today, duration, modality])

  const { data, isLoading, isFetching, error, refetch } = useSlots(psicologoUid, queryParams)
  const loadingSlots = isLoading || isFetching

  const now = DateTime.now().setZone(displayTimezone)

  // Agrupa slots disponibles futuros por fecha YYYY-MM-DD en la zona horaria activa
  const slotsByDate = useMemo(() => {
    const map = new Map()
    const rawSlots = data?.slots || []
    for (const s of rawSlots){
      const dt = DateTime.fromISO(s.start).setZone(displayTimezone)
      if (dt <= now) continue
      const key = dt.toISODate()
      if (!map.has(key)) map.set(key, [])
      map.get(key).push({ ...s, status: 'available' })
    }
    for (const [k, arr] of map.entries()){
      map.set(k, arr.sort((a, b) => a.start.localeCompare(b.start)))
    }
    return map
  }, [data?.slots, displayTimezone])

  const blockedByDate = useMemo(() => {
    const map = new Map()
    const rawBlocked = data?.blockedSlots || []
    for (const s of rawBlocked){
      const dt = DateTime.fromISO(s.start).setZone(displayTimezone)
      if (dt <= now) continue
      const key = dt.toISODate()
      if (!map.has(key)) map.set(key, [])
      map.get(key).push({ ...s, status: 'blocked' })
    }
    return map
  }, [data?.blockedSlots, displayTimezone])

  // Los 7 días visibles en la tira semanal
  const weekDays = useMemo(() => {
    const start = today.plus({ days: weekOffset * 7 })
    return Array.from({ length: 7 }, (_, i) => {
      const dt = start.plus({ days: i }).setLocale('es')
      const isoDate = dt.toISODate()
      const available = slotsByDate.get(isoDate) || []
      return {
        dt,
        isoDate,
        weekdayShort: dt.toFormat('ccc').replace('.', ''),
        dayNum: dt.day,
        monthShort: dt.toFormat('LLL').replace('.', ''),
        count: available.length,
        isToday: dt.hasSame(today, 'day'),
      }
    })
  }, [today, weekOffset, slotsByDate])

  const [selectedDate, setSelectedDate] = useState(() => today.toISODate())

  // Al cambiar datos o semana, autoseleccionar el primer día con horarios disponibles
  useEffect(() => {
    const firstWithSlots = weekDays.find(d => d.count > 0)
    if (firstWithSlots) {
      setSelectedDate(prev => {
        const currentInWeek = weekDays.find(d => d.isoDate === prev)
        if (currentInWeek && currentInWeek.count > 0) return prev
        return firstWithSlots.isoDate
      })
    } else if (!weekDays.some(d => d.isoDate === selectedDate)) {
      setSelectedDate(weekDays[0]?.isoDate || today.toISODate())
    }
  }, [weekDays, selectedDate, today])

  const selectedDayObj = weekDays.find(d => d.isoDate === selectedDate) || weekDays[0]
  const activeSlots = slotsByDate.get(selectedDate) || []
  const activeBlocked = blockedByDate.get(selectedDate) || []
  const periods = useMemo(() => groupByPeriod(activeSlots, displayTimezone), [activeSlots, displayTimezone])

  // Primera fecha disponible en los próximos 30 días (para salto directo)
  const nearestAvailable = useMemo(() => {
    const dates = Array.from(slotsByDate.keys()).sort()
    if (!dates.length) return null
    const firstIso = dates[0]
    const dt = DateTime.fromISO(firstIso, { zone: displayTimezone }).setLocale('es')
    const diffDays = Math.max(0, Math.round(dt.diff(today, 'days').days))
    return {
      isoDate: firstIso,
      weekIndex: Math.min(4, Math.floor(diffDays / 7)),
      label: dt.toFormat("ccc d 'de' LLL").replace('.', ''),
    }
  }, [slotsByDate, displayTimezone, today])

  const jumpToNearestAvailable = () => {
    if (!nearestAvailable) return
    setWeekOffset(nearestAvailable.weekIndex)
    setSelectedDate(nearestAvailable.isoDate)
  }

  // Verificar si hay horas en la semana siguiente dentro de los 30 días consultados
  const nextWeekHasSlots = useMemo(() => {
    const nextStart = today.plus({ days: (weekOffset + 1) * 7 })
    for (let i = 0; i < 7; i++){
      const iso = nextStart.plus({ days: i }).toISODate()
      if ((slotsByDate.get(iso) || []).length > 0) return true
    }
    return false
  }, [today, weekOffset, slotsByDate])

  const rangeLabel = useMemo(() => {
    const first = weekDays[0]?.dt
    const last = weekDays[6]?.dt
    if (!first || !last) return ''
    if (first.month === last.month) {
      return `${first.day} – ${last.day} de ${first.toFormat('LLLL yyyy')}`
    }
    return `${first.day} ${first.toFormat('LLL').replace('.', '')} – ${last.day} ${last.toFormat('LLL yyyy').replace('.', '')}`
  }, [weekDays])

  return (
    <div className="space-y-4" aria-live="polite">
      <TimezoneBanner compact />
      {/* Navegación semanal */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setWeekOffset(w => Math.max(0, w - 1))}
          disabled={weekOffset === 0}
          aria-label="Semana anterior"
          className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-surface-border bg-white text-surface-fg hover:border-brand hover:text-[#0E8C94] disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="text-center">
          <div className="text-sm font-bold text-surface-fg capitalize">{rangeLabel}</div>
          <div className="text-[11px] text-surface-muted flex items-center justify-center gap-1">
            <Clock size={11} aria-hidden="true" />
            {getTimezoneLabel(displayTimezone)}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setWeekOffset(w => Math.min(4, w + 1))}
          disabled={weekOffset >= 4}
          aria-label="Semana siguiente"
          className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-surface-border bg-white text-surface-fg hover:border-brand hover:text-[#0E8C94] disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Tira de 7 días */}
      <div className="grid grid-cols-7 gap-1.5" role="tablist" aria-label="Días de la semana">
        {weekDays.map(d => {
          const isSelected = d.isoDate === selectedDate
          const hasSlots = d.count > 0
          return (
            <button
              key={d.isoDate}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-label={`${d.dt.toFormat("cccc d 'de' LLLL")}: ${hasSlots ? `${d.count} horarios disponibles` : 'sin horarios'}`}
              onClick={() => setSelectedDate(d.isoDate)}
              className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                isSelected
                  ? 'bg-brand text-white border-brand shadow-sm'
                  : hasSlots
                    ? 'bg-white border-brand/30 text-surface-fg hover:border-brand hover:bg-brand/5'
                    : 'bg-slate-50 border-slate-200/80 text-slate-400 hover:border-slate-300'
              }`}
            >
              <span className={`text-[10px] font-semibold uppercase tracking-wide ${isSelected ? 'text-white/90' : ''}`}>
                {d.weekdayShort}
              </span>
              <span className="text-base font-bold leading-tight mt-0.5">{d.dayNum}</span>
              <span className={`mt-1 h-1.5 w-1.5 rounded-full ${
                hasSlots
                  ? (isSelected ? 'bg-white' : 'bg-brand')
                  : 'bg-transparent'
              }`} aria-hidden="true" />
            </button>
          )
        })}
      </div>

      {/* Estado de carga / error / horarios */}
      {loadingSlots ? (
        <div className="space-y-3 py-2" aria-label="Cargando horarios">
          <div className="text-xs font-medium text-surface-muted">
            Actualizando horarios para modalidad <span className="capitalize font-semibold">{modality}</span>…
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-10 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        </div>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm text-red-800 space-y-2.5">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error.message || 'No se pudo cargar la disponibilidad.'}</span>
          </div>
          <button type="button" onClick={() => refetch()} className="btn btn-outline text-xs py-1.5 min-h-[34px]">
            Reintentar
          </button>
        </div>
      ) : (
        <div className="pt-2 border-t border-surface-border/70 space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-sm font-bold text-surface-fg capitalize flex items-center gap-1.5">
              <CalendarDays size={15} className="text-brand" aria-hidden="true" />
              {selectedDayObj?.dt.toFormat("cccc d 'de' LLLL")}
            </div>
            {activeSlots.length > 0 && (
              <span className="text-xs font-semibold text-[#0B7A81] bg-brand/10 px-2.5 py-0.5 rounded-full">
                {activeSlots.length} {activeSlots.length === 1 ? 'hora libre' : 'horas libres'}
              </span>
            )}
          </div>

          {periods.length > 0 ? (
            <div className="space-y-4">
              {periods.map(period => {
                const Icon = period.icon
                return (
                  <div key={period.key} className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-surface-muted uppercase tracking-wide">
                      <Icon size={13} className="text-accent" aria-hidden="true" />
                      {period.label}
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {period.items.map(slot => (
                        <button
                          key={slot.start}
                          type="button"
                          onClick={() => onSelect?.(slot)}
                          aria-label={`Reservar el ${selectedDayObj?.dt.toFormat("d 'de' LLLL")} a las ${formatTime(slot.start, displayTimezone)}`}
                          className="min-h-[44px] px-2.5 py-2 rounded-xl border-2 border-[#0D8E96]/55 bg-[#F2FAFA] text-sm font-extrabold text-[#07595F] hover:bg-[#0D8E96] hover:text-white hover:border-[#0D8E96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7C84] transition-all shadow-sm"
                        >
                          {formatTime(slot.start, displayTimezone)}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 text-center space-y-3">
              <p className="text-sm font-semibold text-surface-fg">
                No hay horarios disponibles en modalidad <span className="capitalize">{modality}</span> para este día.
              </p>
              <p className="text-xs text-surface-muted">
                Selecciona otro día marcado con punto turquesa{weekOffset < 4 ? ', revisa la semana siguiente' : ''}{canSwitchModality ? ` o prueba cambiando a modalidad ${otherModality}` : ''}.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {nearestAvailable && nearestAvailable.isoDate !== selectedDate && (
                  <button
                    type="button"
                    onClick={jumpToNearestAvailable}
                    className="btn btn-brand text-xs py-2 min-h-[36px]"
                  >
                    <CalendarDays size={14} aria-hidden="true" />
                    <span>Ir a la fecha más cercana disponible ({nearestAvailable.label})</span>
                  </button>
                )}
                {canSwitchModality && (
                  <button
                    type="button"
                    onClick={() => onChangeModality(otherModality)}
                    className="btn btn-outline text-xs py-2 min-h-[36px] capitalize"
                  >
                    Probar en modalidad {otherModality}
                  </button>
                )}
                {weekOffset < 4 && !nearestAvailable && (
                  <button
                    type="button"
                    onClick={() => setWeekOffset(w => Math.min(4, w + 1))}
                    className="btn btn-outline text-xs py-2 min-h-[36px]"
                  >
                    {nextWeekHasSlots ? 'Ir a la próxima semana con horas' : 'Ver semana siguiente'}
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}

          {activeBlocked.length > 0 && (
            <p className="text-xs text-surface-muted">
              Algunos bloques de este día ya están reservados o no disponibles en box.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
