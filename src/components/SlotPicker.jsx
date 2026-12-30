import { useEffect, useMemo, useState } from 'react'
import { DateTime } from 'luxon'
import { Clock, CalendarDays, Sunrise, Sun, Moon, AlertCircle, Sparkles } from 'lucide-react'
import { useSlots } from '../hooks/useSlots'
import { formatDate, formatTime, getTimezoneLabel } from '../lib/dates'
import { useTimezoneStore } from '../lib/timezoneStore'
import MonthCalendar from './MonthCalendar'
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

export default function SlotPicker({
  psicologoUid,
  servicio,
  availableModalities = [],
  onChangeModality,
  fonasaOnly = false,
  value,
  onChange,
}){
  const { displayTimezone } = useTimezoneStore()
  const today = useMemo(() => DateTime.now().setZone(displayTimezone).startOf('day'), [displayTimezone])
  const selectedDate = value ? DateTime.fromISO(value).setZone(displayTimezone).toISODate() : null
  const [month, setMonth] = useState(() =>
    value ? DateTime.fromISO(value).setZone(displayTimezone).startOf('month') : today.startOf('month')
  )
  const [pickedDate, setPickedDate] = useState(() => selectedDate || today.toISODate())
  const otherModality = servicio?.modalidad === 'online' ? 'presencial' : 'online'
  const canSwitchModality = Boolean(onChangeModality && availableModalities.includes(otherModality))

  const monthRange = useMemo(() => ({
    from: month.startOf('month').toISO(),
    to: month.endOf('month').toISO(),
  }), [month])

  const { data, isLoading, isFetching, error, refetch } = useSlots(psicologoUid, {
    ...monthRange,
    duration: servicio?.duracionMin,
    modality: servicio?.modalidad,
    fonasa: fonasaOnly ? true : undefined,
  })
  const loadingSlots = isLoading || isFetching

  const now = DateTime.now().setZone(displayTimezone)

  const slotsByDate = useMemo(() => {
    const acc = {}
    for (const s of data?.slots || []){
      const dt = DateTime.fromISO(s.start).setZone(displayTimezone)
      if (dt <= now) continue
      const d = dt.toISODate()
      acc[d] = acc[d] || []
      acc[d].push(s)
    }
    return acc
  }, [data?.slots, displayTimezone])

  const blockedByDate = useMemo(() => {
    const acc = {}
    for (const s of data?.blockedSlots || []){
      const dt = DateTime.fromISO(s.start).setZone(displayTimezone)
      if (dt <= now) continue
      const d = dt.toISODate()
      acc[d] = acc[d] || []
      acc[d].push(s)
    }
    return acc
  }, [data?.blockedSlots, displayTimezone])

  const availableDates = useMemo(() => new Set(Object.keys(slotsByDate)), [slotsByDate])
  const sortedAvailableDates = useMemo(() => Array.from(availableDates).sort(), [availableDates])

  // Si hay un día preseleccionado por value, sincronizarlo
  useEffect(() => {
    if (selectedDate) {
      setPickedDate(selectedDate)
      const valMonth = DateTime.fromISO(selectedDate, { zone: displayTimezone }).startOf('month')
      if (valMonth.isValid && !valMonth.hasSame(month, 'month')) {
        setMonth(valMonth)
      }
    }
  }, [selectedDate])

  // Si el bloque seleccionado ya no existe para la modalidad/duración actual, limpiar la selección
  useEffect(() => {
    if (!value || loadingSlots || !Array.isArray(data?.slots)) return
    const valueMs = DateTime.fromISO(value).toMillis()
    const stillAvailable = data.slots.some(s => DateTime.fromISO(s.start).toMillis() === valueMs)
    if (!stillAvailable) {
      onChange?.(null)
    }
  }, [value, loadingSlots, data?.slots, onChange])

  // Si no hay horario elegido todavía y el día actual no tiene cupos, saltar automáticamente al primer día disponible del mes
  useEffect(() => {
    if (value || !sortedAvailableDates.length) return
    if (!availableDates.has(pickedDate)) {
      setPickedDate(sortedAvailableDates[0])
    }
  }, [sortedAvailableDates, availableDates, pickedDate, value])

  const dayAvailable = useMemo(() => {
    return (slotsByDate[pickedDate] || []).slice().sort((a, b) => a.start.localeCompare(b.start))
  }, [slotsByDate, pickedDate])

  const dayBlocked = useMemo(() => {
    return (blockedByDate[pickedDate] || []).slice().sort((a, b) => a.start.localeCompare(b.start))
  }, [blockedByDate, pickedDate])

  const periods = useMemo(() => groupByPeriod(dayAvailable, displayTimezone), [dayAvailable, displayTimezone])

  if (!servicio) {
    return (
      <div className="rounded-xl border border-dashed border-brand/40 bg-brand/5 p-6 text-center text-sm text-surface-muted">
        Primero selecciona una modalidad y duración en el paso 1 para ver los horarios disponibles.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
            {error.message || 'No se pudo cargar la agenda.'}
          </span>
          <button type="button" onClick={() => refetch()} className="btn btn-outline text-xs py-1.5 min-h-[34px]">
            Reintentar
          </button>
        </div>
      )}

      <TimezoneBanner compact />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-surface-muted">
        <span>Selecciona un día marcado con punto turquesa y luego elige tu horario.</span>
        <span className="inline-flex items-center gap-1 font-medium">
          <Clock size={13} className="text-brand" aria-hidden="true" />
          {getTimezoneLabel(displayTimezone)}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[330px_1fr] gap-5 items-start">
        {/* Calendario mensual */}
        <div className="rounded-2xl border border-surface-border bg-[#FAFDFD] p-4">
          <MonthCalendar
            value={pickedDate ? DateTime.fromISO(pickedDate, { zone: displayTimezone }).toISO() : null}
            availableDates={availableDates}
            onChange={(iso) => {
              const d = DateTime.fromISO(iso, { zone: displayTimezone }).startOf('day')
              if (d < today) return
              setPickedDate(d.toISODate())
            }}
            month={month}
            onMonthChange={setMonth}
          />
        </div>

        {/* Panel de horarios del día seleccionado */}
        <div className="rounded-2xl border border-surface-border bg-white p-4 sm:p-5 space-y-4 min-h-[280px]">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-surface-border/70">
            <div className="text-sm sm:text-base font-bold text-surface-fg capitalize flex items-center gap-2">
              <CalendarDays size={17} className="text-brand shrink-0" aria-hidden="true" />
              {pickedDate ? formatDate(pickedDate, displayTimezone) : 'Selecciona un día'}
            </div>
            {!loadingSlots && dayAvailable.length > 0 && (
              <span className="text-xs font-semibold text-[#0B7A81] bg-brand/10 px-2.5 py-0.5 rounded-full">
                {dayAvailable.length} {dayAvailable.length === 1 ? 'horario libre' : 'horarios libres'}
              </span>
            )}
          </div>

          {loadingSlots ? (
            <div className="space-y-3 py-2" aria-label="Cargando horarios">
              <div className="text-xs font-medium text-surface-muted">
                Actualizando horarios para modalidad <span className="capitalize font-semibold">{servicio?.modalidad}</span>…
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                  <div key={i} className="h-11 rounded-xl bg-slate-100 animate-pulse" />
                ))}
              </div>
            </div>
          ) : periods.length > 0 ? (
            <div className="space-y-4">
              {periods.map(period => {
                const Icon = period.icon
                return (
                  <div key={period.key} className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-surface-muted uppercase tracking-wide">
                      <Icon size={13} className="text-accent" aria-hidden="true" />
                      {period.label}
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {period.items.map(s => {
                        const active = value === s.start
                        return (
                          <button
                            key={s.start}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onChange?.(s.start)}
                            className={`min-h-[44px] px-3 py-2 rounded-xl border text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                              active
                                ? 'bg-brand text-white border-brand shadow-sm ring-2 ring-brand/25'
                                : 'bg-white border-brand/30 text-[#0B7A81] hover:bg-brand hover:text-white hover:border-brand'
                            }`}
                          >
                            {formatTime(s.start, displayTimezone)}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm font-semibold text-surface-fg">
                No hay horarios disponibles en modalidad <span className="capitalize">{servicio?.modalidad}</span>
                {fonasaOnly ? ' (FONASA)' : ''} para este día.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {canSwitchModality && (
                  <button
                    type="button"
                    onClick={() => onChangeModality(otherModality)}
                    className="btn btn-brand text-xs capitalize"
                  >
                    Probar en modalidad {otherModality}
                  </button>
                )}
                {sortedAvailableDates.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setPickedDate(sortedAvailableDates[0])}
                    className="btn btn-outline text-xs"
                  >
                    <Sparkles size={14} className="text-brand" aria-hidden="true" />
                    Ir al próximo día con horas ({formatDate(sortedAvailableDates[0], displayTimezone)})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMonth(m => m.plus({ months: 1 }))}
                    className="btn btn-outline text-xs"
                  >
                    Ver {month.plus({ months: 1 }).setLocale('es').toFormat('LLLL yyyy')}
                  </button>
                )}
              </div>
              {sortedAvailableDates.length === 0 && (
                <p className="text-xs text-surface-muted">
                  No quedan horas libres en modalidad <span className="capitalize">{servicio?.modalidad}</span> durante {month.setLocale('es').toFormat('LLLL')}.
                </p>
              )}
            </div>
          )}

          {dayBlocked.length > 0 && (
            <div className="pt-2 border-t border-surface-border/60 text-xs text-surface-muted">
              Algunos horarios de este día ya están ocupados en agenda o box presencial.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
