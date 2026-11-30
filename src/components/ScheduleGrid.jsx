import { useMemo, useState } from 'react'
import { DateTime } from 'luxon'
import { useSlots } from '../hooks/useSlots'
import { TZ, getNextTwoWeeks, formatDate, formatTime } from '../lib/dates'

export default function ScheduleGrid({ psicologoUid, duration, modality, onSelect }){
  const initial = useMemo(() => getNextTwoWeeks(), [])
  const [range] = useState(initial)
  const queryParams = useMemo(
    () => ({ ...range, duration, modality }),
    [range, duration, modality]
  )
  const { data, isLoading, error } = useSlots(psicologoUid, queryParams)
  const slots = data?.slots || []
  const blockedSlots = data?.blockedSlots || []

  const days = useMemo(() => {
    const entries = [
      ...slots.map(s => ({ ...s, status: 'available' })),
      ...blockedSlots.map(s => ({ ...s, status: 'blocked' }))
    ]
    const map = new Map()
    for (const s of entries){
      const d = DateTime.fromISO(s.start, { zone: TZ }).toISODate()
      if (!map.has(d)) map.set(d, [])
      map.get(d).push(s)
    }
    return Array.from(map.entries()).map(([date, arr]) => ({
      date,
      slots: arr.sort((a,b) => a.start.localeCompare(b.start))
    }))
  }, [slots, blockedSlots])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold">Disponibilidad proximas 2 semanas</h4>
        <div className="text-sm text-surface-muted">Zona horaria: America/Santiago</div>
      </div>
      {isLoading && <div className="text-sm text-surface-muted">Cargando disponibilidad...</div>}
      {error && !isLoading && <div role="alert" className="text-sm text-red-600">{error.message || 'No se pudo cargar la disponibilidad.'}</div>}
      {!isLoading && !error && days.length === 0 && (
        <div className="text-sm text-surface-muted">Sin horarios disponibles para las próximas 2 semanas.</div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {days.map(d => (
          <div key={d.date} className="card p-3">
            <div className="text-sm font-medium mb-2">{formatDate(d.date)}</div>
            <div className="flex flex-wrap gap-2">
              {d.slots.map(s => {
                const start = DateTime.fromISO(s.start, { zone: TZ })
                const now = DateTime.now().setZone(TZ)
                const isPast = start <= now
                const isBlocked = s.status === 'blocked'
                const disabled = isPast || isBlocked
                return (
                  <button
                    key={`${s.start}-${s.status||'ok'}`}
                    disabled={disabled}
                    onClick={() => !isBlocked && onSelect?.(s)}
                    className={`px-2.5 py-1 rounded-md border text-sm transition ${isBlocked ? 'border-dashed border-surface-border bg-surface text-surface-muted' : 'hover:bg-brand hover:text-white'} ${disabled ? 'opacity-60 cursor-not-allowed hover:bg-transparent hover:text-inherit' : ''}`}
                    title={isBlocked ? (s.reason || 'No disponible') : undefined}
                  >
                    {formatTime(s.start)} {isBlocked ? '- no disp.' : ''}
                  </button>
                )
              })}
              {d.slots.length === 0 && <div className="text-xs text-surface-muted">Sin horarios</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
