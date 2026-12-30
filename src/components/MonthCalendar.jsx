import { DateTime } from 'luxon'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { TZ } from '../lib/dates'

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export default function MonthCalendar({ value, onChange, month, onMonthChange, availableDates }){
  const today = DateTime.now().setZone(TZ).startOf('day')
  const visible = (month || today).setLocale('es')
  const start = visible.startOf('month').startOf('week')
  const days = []
  for (let i = 0; i < 42; i++){
    days.push(start.plus({ days: i }))
  }

  const isSameDay = (a, b) => a && b && a.hasSame(b, 'day')
  const selected = value ? DateTime.fromISO(value, { zone: TZ }) : null
  const isCurrentOrPastMonth = visible.startOf('month') <= today.startOf('month')

  return (
    <div className="w-full select-none">
      {/* Cabecera del mes */}
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          disabled={isCurrentOrPastMonth}
          onClick={() => onMonthChange?.(visible.minus({ months: 1 }))}
          aria-label="Mes anterior"
          className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-surface-border bg-white text-surface-fg hover:border-brand hover:text-[#0E8C94] disabled:opacity-35 disabled:cursor-not-allowed transition"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="text-sm sm:text-base font-bold text-surface-fg capitalize">
          {visible.toFormat('LLLL yyyy')}
        </div>
        <button
          type="button"
          onClick={() => onMonthChange?.(visible.plus({ months: 1 }))}
          aria-label="Mes siguiente"
          className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-surface-border bg-white text-surface-fg hover:border-brand hover:text-[#0E8C94] transition"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Días de la semana */}
      <div className="grid grid-cols-7 text-[11px] font-bold uppercase tracking-wide text-surface-muted mb-2">
        {WEEKDAYS.map(d => (
          <div key={d} className="py-1 text-center">{d}</div>
        ))}
      </div>

      {/* Grilla de días */}
      <div className="grid grid-cols-7 gap-1.5" role="grid" aria-label={visible.toFormat('LLLL yyyy')}>
        {days.map(d => {
          const isoDate = d.toISODate()
          const inMonth = d.month === visible.month
          const isPast = d < today
          const isToday = d.hasSame(today, 'day')
          const active = selected && isSameDay(selected, d)
          const hasAvailability = availableDates ? availableDates.has(isoDate) : false

          return (
            <button
              key={isoDate}
              type="button"
              disabled={isPast}
              onClick={() => onChange?.(d.toISO())}
              aria-pressed={!!active}
              aria-label={`${d.toFormat("cccc d 'de' LLLL")}${hasAvailability ? ', con horarios disponibles' : ''}`}
              className={`relative aspect-square rounded-xl text-sm flex flex-col items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                active
                  ? 'bg-brand text-white font-bold shadow-sm ring-2 ring-brand/30'
                  : isPast
                    ? 'text-slate-300 cursor-not-allowed'
                    : hasAvailability && inMonth
                      ? 'bg-brand/10 text-[#0B7A81] font-bold border border-brand/25 hover:bg-brand/20'
                      : inMonth
                        ? 'text-surface-fg hover:bg-slate-100 border border-transparent'
                        : 'text-slate-300 hover:bg-slate-50'
              } ${isToday && !active ? 'ring-1 ring-inset ring-brand/50' : ''}`}
            >
              <span className="leading-none">{d.day}</span>
              {hasAvailability && !isPast && (
                <span
                  className={`mt-1 h-1.5 w-1.5 rounded-full ${active ? 'bg-white' : 'bg-brand'}`}
                  aria-hidden="true"
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Leyenda visual */}
      <div className="mt-4 pt-3 border-t border-surface-border/70 flex flex-wrap items-center gap-4 text-xs text-surface-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden="true" />
          Con horas libres
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-brand ring-2 ring-brand/30" aria-hidden="true" />
          Día elegido
        </span>
      </div>
    </div>
  )
}
