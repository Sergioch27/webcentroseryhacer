import { useMemo, useState } from 'react'
import { DateTime } from 'luxon'
import { useSlots } from '../hooks/useSlots'
import { formatDate, formatTime, TZ } from '../lib/dates'
import MonthCalendar from './MonthCalendar'

export default function SlotPicker({ psicologoUid, servicio, value, onChange }){
  const today = DateTime.now().setZone(TZ).startOf('day')
  const [month, setMonth] = useState(today)
  const monthRange = useMemo(() => ({ from: month.startOf('month').toISO(), to: month.endOf('month').toISO() }), [month])
  const { data, isLoading, error } = useSlots(psicologoUid, { ...monthRange, duration: servicio?.duracionMin, modality: servicio?.modalidad })
  const slots = data?.slots || []
  const blockedSlots = data?.blockedSlots || []

  const slotsByDate = useMemo(() => slots.reduce((acc, s) => {
    const d = DateTime.fromISO(s.start, { zone: TZ }).toISODate()
    acc[d] = acc[d] || []
    acc[d].push(s)
    return acc
  }, {}), [slots])

  const blockedByDate = useMemo(() => blockedSlots.reduce((acc, s) => {
    const d = DateTime.fromISO(s.start, { zone: TZ }).toISODate()
    acc[d] = acc[d] || []
    acc[d].push(s)
    return acc
  }, {}), [blockedSlots])

  const selectedDate = value ? DateTime.fromISO(value, { zone: TZ }).toISODate() : null
  const [pickedDate, setPickedDate] = useState(selectedDate || today.toISODate())

  const dayOptions = useMemo(() => {
    const available = (slotsByDate[pickedDate] || []).map(s => ({ ...s, status: 'available' }))
    const blocked = (blockedByDate[pickedDate] || []).map(s => ({ ...s, status: 'blocked' }))
    return [...available, ...blocked].sort((a,b) => a.start.localeCompare(b.start))
  }, [slotsByDate, blockedByDate, pickedDate])

  return (
    <div className="flex flex-col gap-3">
      {error && <p role="alert" className="text-red-600 text-sm">{error.message}</p>}
      <div className="text-sm text-surface-muted">Selecciona un dia. Los dias anteriores estan deshabilitados.</div>
      <div className="grid grid-cols-1 md:grid-cols-[360px_1fr] gap-6">
        <div className="card p-4 bg-white/90 border border-surface-border/70 shadow-sm">
          <MonthCalendar
            value={pickedDate ? DateTime.fromISO(pickedDate, { zone: TZ }).toISO() : null}
            onChange={(iso) => {
              const d = DateTime.fromISO(iso, { zone: TZ }).startOf('day')
              if (d < today) return
              setPickedDate(d.toISODate())
            }}
            month={month}
            onMonthChange={setMonth}
          />
        </div>
        <div className="card p-4 bg-white/90 border border-surface-border/70 shadow-sm">
          <div className="text-sm font-medium mb-2">{pickedDate ? `Disponibilidad para ${formatDate(pickedDate)}` : 'Selecciona un dia'}</div>
          {isLoading && <div className="text-sm text-surface-muted">Cargando...</div>}
          <div className="flex flex-wrap gap-2">
            {dayOptions.map(s => {
              const active = value === s.start && s.status !== 'blocked'
              const start = DateTime.fromISO(s.start, { zone: TZ })
              const now = DateTime.now().setZone(TZ)
              const isPast = start <= now
              const isBlocked = s.status === 'blocked'
              const disabled = isPast || isBlocked
              return (
                <button
                  key={`${s.start}-${s.status||'ok'}`}
                  disabled={disabled}
                  onClick={() => !isBlocked && onChange?.(s.start)}
                  className={`px-2.5 py-1 rounded-md border text-sm transition ${
                    active ? 'bg-brand text-white border-brand' : isBlocked ? 'border-dashed border-surface-border bg-surface text-surface-muted' : 'hover:bg-brand hover:text-white'
                  } ${disabled ? 'opacity-60 cursor-not-allowed hover:bg-transparent hover:text-inherit' : ''}`}
                  title={isBlocked ? (s.reason || 'No disponible') : undefined}
                >
                  {formatTime(s.start)} {isBlocked ? '- no disp.' : ''}
                </button>
              )
            })}
            {dayOptions.length === 0 && !isLoading && <div className="text-sm text-surface-muted">No hay horarios para este dia.</div>}
          </div>
          {blockedByDate[pickedDate]?.length ? <div className="text-xs text-surface-muted mt-2">Algunos horarios fueron bloqueados por agenda interna o disponibilidad de box.</div> : null}
        </div>
      </div>
      {slots.length === 0 && !isLoading && <div className="text-sm text-surface-muted">No hay horarios disponibles para este mes.</div>}
    </div>
  )
}
