import { DateTime } from 'luxon'
import { TZ } from '../lib/dates'

const WEEKDAYS = ['L','M','X','J','V','S','D']

export default function MonthCalendar({ value, onChange, month, onMonthChange }){
  const today = DateTime.now().setZone(TZ).startOf('day')
  const visible = (month || today).setLocale('es')
  const start = visible.startOf('month').startOf('week') // Monday as start depending on locale
  const days = []
  for (let i=0;i<42;i++){
    days.push(start.plus({ days: i }))
  }

  const isSameDay = (a,b) => a && b && a.hasSame(b, 'day')
  const selected = value ? DateTime.fromISO(value, { zone: TZ }) : null

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <button className="btn btn-outline" onClick={()=> onMonthChange?.(visible.minus({ months:1 }))}>{'<'}</button>
        <div className="font-medium">{visible.setLocale('es').toFormat("LLLL yyyy")}</div>
        <button className="btn btn-outline" onClick={()=> onMonthChange?.(visible.plus({ months:1 }))}>{'>'}</button>
      </div>
      <div className="grid grid-cols-7 text-xs text-surface-muted mb-1">
        {WEEKDAYS.map(d => <div key={d} className="py-1 text-center">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map(d => {
          const inMonth = d.month === visible.month
          const disabled = d < today
          const active = selected && isSameDay(selected, d)
          return (
            <button
              key={d.toISODate()}
              disabled={disabled}
              onClick={()=> onChange?.(d.toISO())}
              className={`aspect-square rounded-md border text-sm flex items-center justify-center transition ${
                active ? 'bg-brand text-white border-brand' : 'hover:border-brand'
              } ${inMonth ? '' : 'opacity-40'} ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
              aria-label={d.toISODate()}
            >
              {d.day}
            </button>
          )
        })}
      </div>
    </div>
  )
}
